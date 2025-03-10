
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
      console.warn('No file name provided in request, using default');
      body.fileName = 'audio-file.mp4';
    }

    if (!fileType) {
      console.warn('No file type provided in request, using default');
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

    try {
      // Using the Jobs API with direct upload
      console.log('Creating job with CloudConvert API');
      
      // Step 1: Create a job with import/upload, convert, and export tasks
      const createJobResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tasks: {
            'upload-task': {
              operation: 'import/upload'
            },
            'convert-task': {
              operation: 'convert',
              input: 'upload-task',
              output_format: 'mp3',
              engine: 'ffmpeg',
              options: {
                audio_codec: 'mp3',
                audio_bitrate: '128k',
                audio_channels: 2
              }
            },
            'export-task': {
              operation: 'export/url',
              input: 'convert-task'
            }
          },
          tag: 'echonote-conversion'
        })
      });
      
      if (!createJobResponse.ok) {
        const errorText = await createJobResponse.text();
        console.error('Failed to create CloudConvert job:', createJobResponse.status, errorText);
        throw new Error(`CloudConvert job creation failed: ${createJobResponse.status} - ${errorText}`);
      }
      
      const jobData = await createJobResponse.json();
      console.log('Job created successfully:', jobData.data.id);
      
      // Step 2: Get the upload task details
      const uploadTask = jobData.data.tasks.find(task => task.name === 'upload-task');
      
      if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
        console.error('Invalid upload task in response:', JSON.stringify(uploadTask));
        throw new Error('Could not find valid upload task in job response');
      }
      
      // Step 3: Get the signed URL and form data
      const formUrl = uploadTask.result.form.url;
      const formParams = uploadTask.result.form.parameters;
      
      if (!formUrl) {
        console.error('No form URL found in upload task');
        throw new Error('Missing form URL for file upload');
      }
      
      console.log('Got signed upload URL:', formUrl);
      
      // Step 4: Convert base64 to binary for upload
      const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
      console.log('Converted base64 to binary, length:', binaryData.length);
      
      // Step 5: Create FormData for upload
      const formData = new FormData();
      
      // Add form parameters
      if (formParams) {
        Object.entries(formParams).forEach(([key, value]) => {
          if (value !== null && value !== undefined) {
            console.log(`Adding form parameter: ${key}`);
            formData.append(key, String(value));
          }
        });
      }
      
      // Create blob and add file to form
      const blob = new Blob([binaryData], { type: body.fileType || 'audio/mp4' });
      formData.append('file', blob, body.fileName || 'audio-file.mp4');
      
      // Step 6: Upload the file to CloudConvert
      console.log('Uploading file to signed URL...');
      
      const uploadResponse = await fetch(formUrl, {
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
        
        console.error('File upload to CloudConvert failed:', uploadResponse.status, errorText);
        throw new Error(`File upload failed: ${uploadResponse.status} - ${errorText}`);
      }
      
      console.log('File uploaded successfully to CloudConvert');

      // Step 7: Wait for the conversion job to complete
      const jobId = jobData.data.id;
      console.log('Waiting for job completion:', jobId);
      
      let isComplete = false;
      let attempts = 0;
      const maxAttempts = 30;
      let downloadUrl = null;
      
      // Poll for job completion
      while (!isComplete && attempts < maxAttempts) {
        attempts++;
        console.log(`Checking job status (attempt ${attempts}/${maxAttempts})...`);
        
        // Wait between polling attempts
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        try {
          const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
            headers: {
              'Authorization': `Bearer ${apiKey}`
            }
          });
          
          if (!statusResponse.ok) {
            console.warn(`Job status check failed (attempt ${attempts}):`, statusResponse.status);
            continue;
          }
          
          const statusData = await statusResponse.json();
          console.log(`Job status (attempt ${attempts}):`, statusData.data.status);
          
          // Check for errors
          if (statusData.data.status === 'error') {
            console.error('Job failed:', statusData.data.message || 'Unknown error');
            throw new Error(`Conversion job failed: ${statusData.data.message || 'Unknown error'}`);
          }
          
          // Check if export task is complete
          const exportTask = statusData.data.tasks.find(task => task.name === 'export-task');
          if (exportTask && exportTask.status === 'finished') {
            console.log('Export task completed');
            
            if (exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
              downloadUrl = exportTask.result.files[0].url;
              console.log('Download URL found:', downloadUrl);
              isComplete = true;
            } else {
              console.error('Export task completed but no download URL found');
              throw new Error('Export task completed but no files were generated');
            }
          }
        } catch (error) {
          console.warn(`Error in status check (attempt ${attempts}):`, error.message);
          // Continue polling instead of failing the entire process
        }
      }
      
      if (!isComplete || !downloadUrl) {
        console.error('Job did not complete successfully within the timeout period');
        throw new Error('Conversion timed out or failed to produce download URL');
      }
      
      // Step 8: Download the converted file
      console.log('Downloading converted file...');
      const fileResponse = await fetch(downloadUrl);
      
      if (!fileResponse.ok) {
        console.error('Failed to download converted file:', fileResponse.status);
        throw new Error(`Failed to download converted file: ${fileResponse.status}`);
      }
      
      // Convert the downloaded file to base64
      const fileBuffer = await fileResponse.arrayBuffer();
      console.log('Downloaded file size:', fileBuffer.byteLength, 'bytes');
      
      const fileBase64 = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)));
      console.log('Conversion complete! Converted file to base64, length:', fileBase64.length);
      
      // Return success response with the converted file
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
      throw new Error(`CloudConvert processing failed: ${error.message}`);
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
