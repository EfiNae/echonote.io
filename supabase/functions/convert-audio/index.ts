
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Get CloudConvert signing secret from environment variables
const CLOUDCONVERT_SIGNING_SECRET = Deno.env.get('CLOUDCONVERT_SIGNING_SECRET');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[convert-audio] Function invoked at:', new Date().toISOString());
    
    // Verify CLOUDCONVERT_SIGNING_SECRET is set
    if (!CLOUDCONVERT_SIGNING_SECRET) {
      console.error('[convert-audio] Error: CLOUDCONVERT_SIGNING_SECRET is not set in environment variables');
      throw new Error('CLOUDCONVERT_SIGNING_SECRET is not set in environment variables');
    }
    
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

    // Basic validation of file data
    if (fileData.length < 100) {
      console.error('[convert-audio] File data is too small to be valid');
      throw new Error('File data is too small to be valid - possible corruption or transmission error');
    }

    // Generate a unique ID for this conversion
    const uniqueId = crypto.randomUUID();
    console.log('[convert-audio] Generated unique ID:', uniqueId);
    
    // Create the conversion job
    const job = {
      tasks: {
        'import-1': {
          operation: 'import/upload'
        },
        'task-1': {
          operation: 'convert',
          input: 'import-1',
          output_format: 'mp3',
          engine: 'ffmpeg',
          audio_codec: 'mp3',
          audio_bitrate: '64k',
          audio_channels: '1',
          audio_frequency: '22050',
          filename: fileName || `${uniqueId}.${fileType ? fileType.split('/')[1] || 'mp4' : 'mp4'}`
        },
        'export-1': {
          operation: 'export/url',
          input: 'task-1',
          inline: false,
          archive_multiple_files: false
        }
      },
      tag: uniqueId
    };
    
    // Convert job to string for URL
    const jobString = JSON.stringify(job);
    console.log('[convert-audio] Job configuration:', jobString);
    
    // Create expiration timestamp (1 hour from now)
    const expiresTimestamp = Math.floor(Date.now() / 1000) + 3600;
    console.log('[convert-audio] Expiration timestamp:', expiresTimestamp);
    
    // Create signature with detailed logging
    console.log('[convert-audio] Creating signature with message:', `${jobString}${expiresTimestamp}`);
    
    try {
      const encoder = new TextEncoder();
      const message = encoder.encode(`${jobString}${expiresTimestamp}`);
      
      // Import HMAC key
      console.log('[convert-audio] Importing HMAC key with secret length:', CLOUDCONVERT_SIGNING_SECRET.length);
      
      const key = await crypto.subtle.importKey(
        "raw", 
        encoder.encode(CLOUDCONVERT_SIGNING_SECRET), 
        { name: "HMAC", hash: "SHA-256" }, 
        false, 
        ["sign"]
      );
      
      console.log('[convert-audio] Key imported successfully, signing message...');
      const signature = await crypto.subtle.sign("HMAC", key, message);
      
      // Convert signature to hex string
      const signatureHex = Array.from(new Uint8Array(signature))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      console.log('[convert-audio] Generated signature (first 10 chars):', signatureHex.substring(0, 10) + '...');
    
      // Create the signed URL with proper encoding
      const encodedJob = encodeURIComponent(jobString);
      const signedUrl = `https://cloudconvert.com/convert?job=${encodedJob}&expires=${expiresTimestamp}&signature=${signatureHex}`;
      
      console.log('[convert-audio] Created signed URL (length):', signedUrl.length);
      // Log the first part of the URL (for security, not the full URL)
      console.log('[convert-audio] Signed URL pattern:', 
        signedUrl.substring(0, 50) + '...' + 
        signedUrl.substring(signedUrl.length - 20)
      );
      
      // Verify the signed URL is valid
      if (!signedUrl || signedUrl.length < 50) {
        console.error('[convert-audio] Generated invalid signed URL:', signedUrl);
        throw new Error('Failed to generate valid CloudConvert signed URL');
      }
      
      // Return the signed URL and file data
      return new Response(
        JSON.stringify({
          success: true,
          message: "CloudConvert signed URL created",
          signedUrl: signedUrl,
          fileData: fileData,
          uniqueId: uniqueId
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (signError) {
      console.error('[convert-audio] Error during signature creation:', signError);
      throw new Error(`Failed to create signature: ${signError.message}`);
    }
    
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
