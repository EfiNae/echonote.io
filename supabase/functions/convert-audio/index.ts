
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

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
    console.log('convert-audio function invoked at:', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed:', body);
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { fileName, fileType, fileSize } = body || {};
    
    if (!fileName || !fileType) {
      console.error('Missing file information in request');
      throw new Error('File name and type are required');
    }

    console.log('Processing file conversion request:', {
      fileName: fileName,
      fileType: fileType,
      fileSize: `${(fileSize / 1024 / 1024).toFixed(2)}MB`
    });

    // Verify API key exists
    if (!CLOUDCONVERT_API_KEY) {
      console.error('CloudConvert API key is missing or invalid');
      throw new Error('CloudConvert API key is not configured');
    }

    // Create a job using the CloudConvert REST API directly
    const apiUrl = 'https://api.cloudconvert.com/v2/jobs';
    console.log('Creating job directly with CloudConvert API');

    try {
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
        throw new Error(`CloudConvert job creation failed: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      console.log('CloudConvert job created successfully:', result.data.id);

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
          uploadUrl: uploadTask.result.form.url,
          uploadFormData: uploadTask.result.form.parameters
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (fetchError) {
      console.error('Error making request to CloudConvert:', fetchError);
      throw new Error(`CloudConvert API error: ${fetchError.message}`);
    }
    
  } catch (error) {
    console.error('Error in convert-audio function:', error);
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
