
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
    
    console.log('Using input format:', inputFormat);

    // Convert base64 to binary
    console.log('Converting base64 to binary');
    const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
    
    if (!binaryData || binaryData.length === 0) {
      console.error('Failed to convert base64 to binary data');
      throw new Error('Failed to process file data');
    }
    
    console.log('Binary data created, length:', binaryData.length);

    // Step 1: Use Direct Upload with Signed URL approach
    console.log('Creating direct upload job with CloudConvert API');
    
    try {
      // Create a job definition for direct upload and conversion
      const createJobResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tasks: {
            'upload-my-file': {
              operation: 'import/upload'
            },
            'convert-my-file': {
              operation: 'convert',
              input: 'upload-my-file',
              output_format: 'mp3',
              engine: 'ffmpeg',
              options: {
                audio_codec: 'mp3',
                audio_bitrate: '128',
                audio_channels: '2'
              }
            },
            'export-my-file': {
              operation: 'export/url',
              input: 'convert-my-file'
            }
          }
        })
      });
      
      if (!createJobResponse.ok) {
        const errorText = await createJobResponse.text();
        console.error('CloudConvert job creation failed:', createJobResponse.status, errorText);
        throw new Error(`CloudConvert job creation failed: ${createJobResponse.status} ${errorText}`);
      }
      
      const jobData = await createJobResponse.json();
      console.log('Job created successfully, job data:', JSON.stringify(jobData));
      
      // Find the upload task to get the upload URL
      const uploadTask = jobData.data.tasks.find(task => task.name === 'upload-my-file');
      
      if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
        console.error('Invalid job response structure:', JSON.stringify(jobData));
        throw new Error('Could not find upload task in job response');
      }
      
      const uploadUrl = uploadTask.result.form.url;
      const parameters = uploadTask.result.form.parameters;
      
      if (!uploadUrl) {
        console.error('No upload URL in response:', JSON.stringify(uploadTask));
        throw new Error('No upload URL provided');
      }
      
      console.log('Got upload URL and form parameters:', uploadUrl, parameters);
      
      // Upload the file
      const formData = new FormData();
      
      // Add form parameters from the response
      if (parameters) {
        Object.entries(parameters).forEach(([key, value]) => {
          if (value !== null && value !== undefined) {
            formData.append(key, value.toString());
          }
        });
      }
      
      // Create blob from binary data
      const blob = new Blob([binaryData], { type: body.fileType || 'audio/mp4' });
      formData.append('file', blob, body.fileName || 'audio-file.mp4');
      
      console.log('Uploading file to:', uploadUrl);
      const uploadResponse = await fetch(uploadUrl, {
        method: 'POST',
        body: formData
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
      
      console.log('File uploaded successfully, waiting for processing...');
      
      // Wait for the job to complete
      const jobId = jobData.data.id;
      let isComplete = false;
      let attempts = 0;
      const maxAttempts = 30;
      let exportTask = null;
      
      while (!isComplete && attempts < maxAttempts) {
        attempts++;
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        console.log(`Checking job status, attempt ${attempts}/${maxAttempts}`);
        
        try {
          const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
            headers: {
              'Authorization': `Bearer ${apiKey}`
            }
          });
          
          if (!statusResponse.ok) {
            console.warn(`Error checking job status (attempt ${attempts}):`, statusResponse.status);
            continue;
          }
          
          const statusData = await statusResponse.json();
          
          if (!statusData || !statusData.data) {
            console.warn(`Invalid status response (attempt ${attempts})`);
            continue;
          }
          
          console.log(`Job status (attempt ${attempts}):`, statusData.data.status);
          
          // Check if the export task is complete
          exportTask = statusData.data.tasks.find(task => task.name === 'export-my-file');
          
          if (exportTask && exportTask.status === 'finished') {
            isComplete = true;
            console.log('Export task completed');
          } else if (statusData.data.status === 'error' || (exportTask && exportTask.status === 'error')) {
            const errorMessage = exportTask ? exportTask.message : statusData.data.message;
            console.error('Job failed:', errorMessage || 'Unknown error');
            throw new Error(`Conversion failed: ${errorMessage || 'Unknown error'}`);
          }
        } catch (error) {
          console.warn(`Error in status check (attempt ${attempts}):`, error.message);
          // Continue checking instead of failing the entire process
        }
      }
      
      if (!isComplete) {
        console.error(`Job timed out after ${attempts} attempts`);
        throw new Error(`Conversion timed out after ${attempts} attempts`);
      }
      
      if (!exportTask || !exportTask.result || !exportTask.result.files || !exportTask.result.files.length) {
        console.error('No result files found in export task:', exportTask);
        throw new Error('No result files found');
      }
      
      const fileUrl = exportTask.result.files[0].url;
      
      if (!fileUrl) {
        console.error('No file URL in export task result:', exportTask.result);
        throw new Error('No file URL in result');
      }
      
      console.log('Downloaded file URL:', fileUrl);
      
      // Download the converted file
      const fileResponse = await fetch(fileUrl);
      
      if (!fileResponse.ok) {
        console.error('Failed to download converted file:', fileResponse.status);
        throw new Error(`Failed to download converted file: ${fileResponse.status}`);
      }
      
      const fileBuffer = await fileResponse.arrayBuffer();
      console.log('Downloaded file size:', fileBuffer.byteLength, 'bytes');
      
      // Convert to base64
      const fileBase64 = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)));
      console.log('Conversion complete! Converted file to base64, length:', fileBase64.length);
      
      return new Response(
        JSON.stringify({
          success: true,
          convertedFile: fileBase64,
          mimeType: 'audio/mp3'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
      
    } catch (error) {
      console.error('Error in CloudConvert processing:', error);
      throw error;
    }
    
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
    );
  }
});
