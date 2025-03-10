
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('convert-audio function invoked')
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed');
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { fileData, fileName, fileType } = body || {};
    
    if (!fileData) {
      console.error('No file data provided in request');
      throw new Error('No file data provided');
    }

    if (!fileName) {
      console.error('No file name provided in request');
      // Use a default name if missing
      body.fileName = 'audio-file.mp4';
    }

    if (!fileType) {
      console.error('No file type provided in request');
      // Use a default type if missing
      body.fileType = 'audio/mp4';
    }
    
    console.log('Processing file request:', {
      fileName: body.fileName || 'unnamed',
      fileType: body.fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 'missing'
    });

    // Clean the base64 string (remove data URL prefix if present)
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData
    
    // Check API key availability
    const apiKey = Deno.env.get('CLOUDCONVERT_API_KEY');
    if (!apiKey) {
      console.error('CloudConvert API key not configured');
      throw new Error('CloudConvert API key not configured');
    }

    console.log('Creating import/upload job with CloudConvert API');
    
    // Step 1: Request upload URL from CloudConvert
    let importResponse;
    let importData;

    try {
      console.log('Sending request to CloudConvert import/upload endpoint');
      importResponse = await fetch('https://api.cloudconvert.com/v2/import/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({}) // Empty object required for proper request formatting
      });
      
      if (!importResponse.ok) {
        const errorText = await importResponse.text();
        console.error('CloudConvert import request failed:', importResponse.status, errorText);
        throw new Error(`CloudConvert import failed: ${importResponse.status} ${errorText}`);
      }
      
      importData = await importResponse.json();
      console.log('Import job response received:', JSON.stringify(importData));
      
      if (!importData || !importData.data) {
        console.error('Invalid import response structure:', importData);
        throw new Error('Invalid import response structure: missing data property');
      }
      
      if (!importData.data.url || !importData.data.form) {
        console.error('Import data missing required properties:', JSON.stringify(importData));
        throw new Error('Import data missing url or form properties');
      }
    } catch (error) {
      console.error('Error in import/upload step:', error);
      throw new Error(`Failed to create import job: ${error.message}`);
    }
    
    // Step 2: Upload the file to the provided URL
    let uploadResponse;
    
    try {
      // Convert base64 to a Blob
      console.log('Converting base64 to binary data');
      const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
      
      if (!binaryData || binaryData.length === 0) {
        console.error('Failed to convert base64 to binary data');
        throw new Error('Failed to process file data');
      }
      
      console.log('Binary data created, length:', binaryData.length);
      
      const blob = new Blob([binaryData], { type: body.fileType || 'audio/mp4' });
      console.log('Blob created, size:', blob.size);
      
      const uploadFormData = new FormData();
      
      // Add form parameters from the import response
      if (importData.data.form && typeof importData.data.form.parameters === 'object') {
        console.log('Adding form parameters:', JSON.stringify(importData.data.form.parameters));
        for (const [key, value] of Object.entries(importData.data.form.parameters)) {
          if (value !== null && value !== undefined) {
            uploadFormData.append(key, value.toString());
          }
        }
      } else {
        console.warn('No form parameters found in import response');
      }
      
      // Ensure file field is correctly named as expected by the server
      uploadFormData.append('file', blob, body.fileName || 'audio-file.mp4');
      
      console.log('Uploading file to CloudConvert:', importData.data.url);
      uploadResponse = await fetch(importData.data.url, {
        method: 'POST',
        body: uploadFormData
      });
      
      if (!uploadResponse.ok) {
        let errorText;
        try {
          errorText = await uploadResponse.text();
        } catch (e) {
          errorText = 'Unable to get error details';
        }
        console.error('File upload error:', uploadResponse.status, errorText);
        throw new Error(`File upload failed: ${uploadResponse.status} ${errorText}`);
      }
      
      console.log('File uploaded successfully:', uploadResponse.status);
    } catch (error) {
      console.error('Error in file upload step:', error);
      throw new Error(`File upload failed: ${error.message}`);
    }
    
    // Step 3: Create the conversion task
    let convertData;
    
    try {
      // Determine input format from file type
      let inputFormat = 'mp4'; // Default
      if (body.fileType) {
        const parts = body.fileType.split('/');
        if (parts.length > 1) {
          inputFormat = parts[1].toLowerCase();
          // Handle common MIME type variations
          if (inputFormat === 'mpeg') inputFormat = 'mp3';
          if (inputFormat === 'x-m4a') inputFormat = 'm4a';
          if (inputFormat === 'wav') inputFormat = 'wav';
          if (inputFormat === 'x-wav') inputFormat = 'wav';
          if (inputFormat === 'ogg') inputFormat = 'ogg';
        }
      }
      
      console.log('Creating conversion task with input format:', inputFormat);
      
      const convertResponse = await fetch('https://api.cloudconvert.com/v2/convert', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          import: {
            id: importData.data.id
          },
          input_format: inputFormat,
          output_format: 'mp3',
          engine: 'ffmpeg',
          options: {
            audio_codec: 'mp3',
            audio_bitrate: '128',
            audio_channels: '2'
          }
        })
      });
      
      if (!convertResponse.ok) {
        let errorText;
        try {
          errorText = await convertResponse.text();
        } catch (e) {
          errorText = 'Unable to get error details';
        }
        console.error('CloudConvert conversion error:', convertResponse.status, errorText);
        throw new Error(`CloudConvert conversion failed: ${convertResponse.status} ${errorText}`);
      }
      
      convertData = await convertResponse.json();
      console.log('Convert task response:', JSON.stringify(convertData));
      
      if (!convertData || !convertData.data || !convertData.data.id) {
        console.error('Invalid conversion response structure:', JSON.stringify(convertData));
        throw new Error('Invalid conversion task response structure');
      }
      
      console.log('Conversion task created with ID:', convertData.data.id);
    } catch (error) {
      console.error('Error in conversion creation step:', error);
      throw new Error(`CloudConvert conversion creation failed: ${error.message}`);
    }
    
    // Step 4: Wait for the conversion to complete
    let isComplete = false;
    let attempts = 0;
    const maxAttempts = 30;
    let convertedFileUrl = null;
    
    while (!isComplete && attempts < maxAttempts) {
      attempts++;
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      console.log(`Checking task status, attempt ${attempts}/${maxAttempts}`);
      
      try {
        const statusResponse = await fetch(`https://api.cloudconvert.com/v2/tasks/${convertData.data.id}`, {
          headers: {
            'Authorization': `Bearer ${apiKey}`
          }
        });
        
        if (!statusResponse.ok) {
          console.warn(`Error checking task status (attempt ${attempts}):`, statusResponse.status);
          continue;
        }
        
        const statusData = await statusResponse.json();
        
        if (!statusData || !statusData.data) {
          console.warn(`Invalid status response (attempt ${attempts})`);
          continue;
        }
        
        console.log(`Conversion status (attempt ${attempts}): ${statusData.data.status}`);
        
        if (statusData.data.status === 'finished') {
          isComplete = true;
          
          if (statusData.data.result && statusData.data.result.files && statusData.data.result.files.length > 0) {
            convertedFileUrl = statusData.data.result.files[0].url;
            console.log('Conversion completed, result URL:', convertedFileUrl);
          } else {
            console.error('Conversion completed but no result file found:', JSON.stringify(statusData.data));
            throw new Error('Conversion completed but no result file found');
          }
        } else if (statusData.data.status === 'error') {
          console.error('Conversion failed:', statusData.data.message || 'Unknown error');
          throw new Error(`Conversion failed: ${statusData.data.message || 'Unknown error'}`);
        }
      } catch (error) {
        console.warn(`Error in status check (attempt ${attempts}):`, error.message);
        // Continue checking instead of failing the entire process
      }
    }
    
    if (!convertedFileUrl) {
      console.error(`Conversion timed out or failed after ${attempts} attempts`);
      throw new Error(`Conversion timed out after ${attempts} attempts`);
    }
    
    // Step 5: Download the converted file
    let fileBuffer;
    
    try {
      console.log('Downloading converted file from:', convertedFileUrl);
      
      const fileResponse = await fetch(convertedFileUrl);
      
      if (!fileResponse.ok) {
        console.error('Failed to download converted file:', fileResponse.status);
        throw new Error(`Failed to download converted file: ${fileResponse.status}`);
      }
      
      fileBuffer = await fileResponse.arrayBuffer();
      console.log('Downloaded file size:', fileBuffer.byteLength, 'bytes');
    } catch (error) {
      console.error('Error downloading converted file:', error);
      throw new Error(`Failed to download converted file: ${error.message}`);
    }
    
    // Step 6: Convert to base64 and return
    let fileBase64;
    try {
      fileBase64 = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)));
      console.log('Conversion complete! Converted file to base64, length:', fileBase64.length);
    } catch (err) {
      console.error('Error converting to base64:', err);
      throw new Error(`Failed to convert file to base64: ${err.message}`);
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        convertedFile: fileBase64,
        mimeType: 'audio/mp3'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in convert-audio function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
