
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the native crypto module for encoding
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert direct URL configuration 
// Must end with a trailing slash to correctly accept uploads
const CLOUDCONVERT_UPLOAD_URL = "https://sync.api.cloudconvert.com/v2/import/upload";
// Format for direct URL downloads
const CLOUDCONVERT_DOWNLOAD_FORMAT = "https://sync.api.cloudconvert.com/v2/export/url";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[convert-audio] Function invoked at:', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('[convert-audio] Request body successfully parsed');
    } catch (err) {
      console.error('[convert-audio] Error parsing request body:', err);
      throw new Error(`Invalid request body format: ${err.message}`);
    }
    
    const { fileData, fileName, fileType } = body || {};
    
    if (!fileData) {
      console.error('[convert-audio] No file data provided in request');
      throw new Error('No file data provided');
    }

    console.log('[convert-audio] Processing file conversion request:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 0
    });

    // Extract the base64 data if it includes the data URL prefix
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData;

    // Generate a unique ID for this conversion
    const uniqueId = crypto.randomUUID();
    console.log('[convert-audio] Generated unique ID:', uniqueId);
    
    // Verify the CloudConvert URLs are properly formatted
    if (!CLOUDCONVERT_UPLOAD_URL || !CLOUDCONVERT_DOWNLOAD_FORMAT) {
      console.error('[convert-audio] CloudConvert URLs not properly configured');
      throw new Error('CloudConvert URLs not properly configured');
    }
    
    // Construct direct upload URL for the file
    const uploadUrl = CLOUDCONVERT_UPLOAD_URL;
    console.log('[convert-audio] Using upload URL:', uploadUrl);
    
    // Construct the download URL where the converted file will be available
    const downloadUrl = `${CLOUDCONVERT_DOWNLOAD_FORMAT}/${uniqueId}/output.mp3`;
    console.log('[convert-audio] Generated download URL:', downloadUrl);
    
    // Create form parameters for direct upload
    const uploadFormData = {
      task: "convert",
      output_format: "mp3",
      input_format: fileType ? fileType.split('/')[1] || "mp4" : "mp4",
      engine: "ffmpeg",
      audio_codec: "mp3",
      audio_bitrate: "64k",
      audio_channels: "1",
      audio_frequency: "22050",
      normalize: "true",
      filename: fileName || `${uniqueId}.${fileType ? fileType.split('/')[1] || 'mp4' : 'mp4'}`,
      output_target: downloadUrl,
      timeout: "300"  // 5 minute timeout
    };
    
    console.log('[convert-audio] Upload form parameters:', uploadFormData);

    return new Response(
      JSON.stringify({
        success: true,
        message: "CloudConvert upload parameters generated",
        uploadUrl: uploadUrl,
        uploadFormData: uploadFormData,
        fileData: base64Data,
        downloadUrl: downloadUrl
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('[convert-audio] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `CloudConvert process failed: ${error.message || 'Unknown error'}`,
        stack: error.stack,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
