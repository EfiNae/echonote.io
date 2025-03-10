
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { HmacSha256 } from "https://deno.land/std@0.208.0/crypto/hmac.ts";
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert configuration
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');
const CLOUDCONVERT_SIGNING_SECRET = Deno.env.get('CLOUDCONVERT_SIGNING_SECRET');

// Create a signed URL for CloudConvert
async function createSignedUrl(operation: string, settings: any, expiresAt: string) {
  const payload = {
    operation: operation,
    settings: settings,
    expires_at: expiresAt
  };
  
  // Create URL-safe JSON string
  const payloadString = JSON.stringify(payload);
  const payloadBase64 = btoa(payloadString)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  
  // Generate signature using HMAC-SHA256
  const key = new TextEncoder().encode(CLOUDCONVERT_SIGNING_SECRET!);
  const message = new TextEncoder().encode(payloadBase64);
  const hmac = new HmacSha256(key);
  hmac.update(message);
  const signature = base64Encode(hmac.digest())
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

    console.log('Processing file request:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 'missing'
    });

    // Extract the base64 data if it includes the data URL prefix
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData;

    // Create expiration time (10 minutes from now)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    
    // Define import URL signed parameters
    const importSignedUrl = await createSignedUrl('import/upload', {}, expiresAt);
    
    // Define export signed parameters - convert to MP3
    const exportSignedUrl = await createSignedUrl('export/url', {
      input: 'import',
      output_format: 'mp3',
      audio_codec: 'mp3',
      audio_bitrate: 192
    }, expiresAt);
    
    console.log('CloudConvert signed URLs created:', {
      importUrl: importSignedUrl.url ? 'Valid' : 'Invalid',
      exportUrl: exportSignedUrl.url ? 'Valid' : 'Invalid',
      expiresAt
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Signed URLs generated successfully",
        importUrl: importSignedUrl.url,
        exportUrl: exportSignedUrl.url,
        expiresAt: expiresAt,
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
