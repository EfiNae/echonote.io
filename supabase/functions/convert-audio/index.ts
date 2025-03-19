
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the native crypto module instead of the specific imports
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert configuration
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');

console.log('CloudConvert API Key present:', !!CLOUDCONVERT_API_KEY);

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('convert-audio function invoked');
    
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

    console.log('Processing file conversion request:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 0
    });

    // Extract the base64 data if it includes the data URL prefix
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData;

    // Create a job using the CloudConvert REST API directly
    const apiUrl = 'https://api.cloudconvert.com/v2/jobs';
    console.log('Creating job directly with CloudConvert API');

    // Enhanced audio compression settings for significant file size reduction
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
          'convert-my-file': {
            operation: 'convert',
            input: 'upload-my-file',
            output_format: 'mp3',
            audio_codec: 'mp3',
            audio_bitrate: 32,        // Reduced to 32kbps for extreme compression
            audio_channels: 1,         // Convert to mono
            audio_frequency: 16000,    // Further reduced sample rate that works well with Whisper
            normalize: true            // Normalize audio levels
          },
          'export-my-file': {
            operation: 'export/url',
            input: 'convert-my-file'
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
    console.log('CloudConvert job created successfully:', result);

    // Get the upload task details
    const uploadTask = result.data.tasks.find((task: any) => task.name === 'upload-my-file');
    if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
      throw new Error('No upload form found in CloudConvert response');
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "CloudConvert job created successfully",
        jobId: result.data.id,
        uploadTask: uploadTask,
        uploadUrl: uploadTask.result.form.url,
        uploadFormData: uploadTask.result.form.parameters,
        fileData: base64Data
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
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
