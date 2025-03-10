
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
const CLOUDCONVERT_SIGNING_SECRET = Deno.env.get('CLOUDCONVERT_SIGNING_SECRET');

console.log('CloudConvert API Key present:', !!CLOUDCONVERT_API_KEY);
console.log('CloudConvert Signing Secret present:', !!CLOUDCONVERT_SIGNING_SECRET);

async function createSignUrl(jobType: string, settings: any) {
  console.log('Creating signed URL for job type:', jobType);
  
  // Set expiration to 10 minutes from now
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const payload = {
    operation: jobType,
    settings: settings,
    expires_at: expiresAt
  };

  const payloadStr = JSON.stringify(payload);
  const payloadBase64 = btoa(payloadStr)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  // Create HMAC signature using native crypto
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(CLOUDCONVERT_SIGNING_SECRET!),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payloadBase64)
  );
  
  // Convert the signature to base64 and make it URL safe
  const signature = base64Encode(new Uint8Array(signatureBuffer))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return {
    url: `https://api.cloudconvert.com/v2/signed/${payloadBase64}/${signature}`,
    expires_at: expiresAt
  };
}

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

    console.log('Starting file conversion:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 0
    });

    // Extract the base64 data if it includes the data URL prefix
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData;

    // Create import URL
    const importUrl = await createSignUrl('import/upload', {});
    
    // Create export URL for MP3 conversion
    const exportUrl = await createSignUrl('export/url', {
      input: 'import',
      output_format: 'mp3',
      audio_codec: 'mp3',
      audio_bitrate: 192
    });

    console.log('URLs generated successfully:', {
      importUrl: importUrl.url ? 'valid' : 'invalid',
      exportUrl: exportUrl.url ? 'valid' : 'invalid'
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Signed URLs generated successfully",
        importUrl: importUrl.url,
        exportUrl: exportUrl.url,
        expiresAt: importUrl.expires_at,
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
