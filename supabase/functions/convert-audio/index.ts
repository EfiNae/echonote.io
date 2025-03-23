
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the native crypto module instead of the specific imports
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert URL configuration - direct signed URL from the service
const CLOUDCONVERT_SIGNED_URL = 'https://s.cloudconvert.com/7e150783-1732-4747-823a-5a94d075a44a';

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

    console.log('Using CloudConvert signed URL:', CLOUDCONVERT_SIGNED_URL);
    
    // Configure form parameters for CloudConvert
    const uploadFormData = {
      input: "upload",
      outputformat: "mp3",
      converteroptions: JSON.stringify({
        audio_codec: "mp3",
        audio_bitrate: 64,
        audio_channels: 1,
        audio_frequency: 22050,
        normalize: true
      })
    };
    
    console.log('Configured conversion parameters:', {
      inputMethod: uploadFormData.input,
      outputFormat: uploadFormData.outputformat,
      converterOptions: uploadFormData.converteroptions
    });

    // Generate a unique job ID for tracking
    const jobId = crypto.randomUUID();
    console.log('Generated job ID:', jobId);

    return new Response(
      JSON.stringify({
        success: true,
        message: "CloudConvert URL created successfully",
        uploadUrl: CLOUDCONVERT_SIGNED_URL,
        uploadFormData: uploadFormData,
        fileData: base64Data,
        jobId: jobId
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in convert-audio function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `CloudConvert URL creation failed: ${error.message || 'Unknown error'}`,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
