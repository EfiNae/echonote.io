
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert configuration
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('trim-audio function invoked at:', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed');
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { fileData, fileName, fileType, startTime, endTime } = body || {};
    
    if (!fileData) {
      console.error('No file data provided in request');
      throw new Error('No file data provided');
    }

    if (startTime === undefined || endTime === undefined) {
      console.error('Missing start or end time');
      throw new Error('Start time and end time are required');
    }

    // Calculate duration
    const duration = endTime - startTime;
    if (duration <= 0) {
      throw new Error('End time must be greater than start time');
    }

    console.log('Processing audio trimming request:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      startTime: `${startTime}s`,
      endTime: `${endTime}s`,
      duration: `${duration}s`,
      fileDataLength: fileData ? fileData.length : 0
    });

    // Extract the base64 data if it includes the data URL prefix
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData;

    // Create a job using the CloudConvert REST API directly
    const apiUrl = 'https://api.cloudconvert.com/v2/jobs';
    console.log('Creating trimming job with CloudConvert API');

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
      },
      body: JSON.stringify({
        tasks: {
          'upload-my-file': {
            operation: 'import/upload'
          },
          'trim-my-file': {
            operation: 'convert',
            input: 'upload-my-file',
            output_format: 'mp3',
            audio_codec: 'mp3',
            audio_bitrate: 64,        // Reduced to 64kbps for compression
            audio_channels: 1,         // Convert to mono
            audio_frequency: 22050,    // Reduced sample rate that works well with Whisper
            trim_start_time: startTime,
            trim_end_time: endTime,
            normalize: true            // Normalize audio levels
          },
          'export-my-file': {
            operation: 'export/url',
            input: 'trim-my-file'
          }
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('CloudConvert job creation error:', errorText);
      throw new Error(`CloudConvert job creation failed: ${errorText}`);
    }

    const result = await response.json();
    console.log('CloudConvert trimming job created successfully:', result.data.id);

    // Get the upload task details
    const uploadTask = result.data.tasks.find((task: any) => task.name === 'upload-my-file');
    if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
      throw new Error('No upload form found in CloudConvert response');
    }

    // Prepare for file upload
    const formData = new FormData();
    for (const [key, value] of Object.entries(uploadTask.result.form.parameters)) {
      formData.append(key, value as string);
    }

    // Convert base64 to blob
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const fileBlob = new Blob([bytes], { type: fileType });
    formData.append('file', fileBlob, fileName || 'audio.mp3');

    // Upload the file to CloudConvert
    console.log('Uploading file to CloudConvert...');
    const uploadResponse = await fetch(uploadTask.result.form.url, {
      method: 'POST',
      body: formData
    });

    if (!uploadResponse.ok) {
      const uploadErrorText = await uploadResponse.text();
      console.error('CloudConvert upload error:', uploadErrorText);
      throw new Error(`CloudConvert upload failed: ${uploadErrorText}`);
    }
    console.log('File uploaded to CloudConvert successfully');

    // Poll for job completion
    console.log('Waiting for job completion...');
    let exportUrl: string | null = null;
    const pollStart = Date.now();
    const pollTimeout = 120000; // 2 minutes timeout

    while (!exportUrl && Date.now() - pollStart < pollTimeout) {
      // Wait a bit before polling
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Check job status
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${result.data.id}`, {
        headers: {
          'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
        }
      });

      if (!statusResponse.ok) {
        console.error('Error checking job status:', await statusResponse.text());
        continue;
      }

      const statusResult = await statusResponse.json();
      console.log('Job status:', statusResult.data.status);

      // Find the export task
      const exportTask = statusResult.data.tasks.find((task: any) => task.name === 'export-my-file');
      if (exportTask && exportTask.status === 'finished' && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
        exportUrl = exportTask.result.files[0].url;
        break;
      } else if (statusResult.data.status === 'error') {
        throw new Error(`Job failed: ${JSON.stringify(statusResult.data.message || 'Unknown error')}`);
      }
    }

    if (!exportUrl) {
      throw new Error('Timed out waiting for file conversion');
    }

    // Download the processed file
    console.log('Downloading processed file...');
    const downloadResponse = await fetch(exportUrl);
    if (!downloadResponse.ok) {
      throw new Error(`Failed to download file: ${downloadResponse.statusText}`);
    }

    // Convert to base64
    const arrayBuffer = await downloadResponse.arrayBuffer();
    const processedBase64 = base64Encode(new Uint8Array(arrayBuffer));

    console.log('File processed successfully:', {
      segmentDuration: `${duration}s`,
      processedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Audio segment processed successfully",
        processedBase64,
        startTime,
        endTime
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in trim-audio function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
