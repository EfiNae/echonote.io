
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
// Hardcode the signing secret for debugging purposes to ensure we use the correct value
// We'll verify it matches what the user provided: 8JVKeKr38vfXj9qWRAGq8dmc4XiFiIO6
const CLOUDCONVERT_SIGNING_SECRET = "8JVKeKr38vfXj9qWRAGq8dmc4XiFiIO6"; 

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
    
    const { fileName, fileType } = body || {};
    
    if (!fileName) {
      console.error('No file name provided in request');
      throw new Error('No file name provided');
    }

    console.log('Using hardcoded signing secret:', CLOUDCONVERT_SIGNING_SECRET);
    
    console.log('Creating signed URL for file conversion:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown'
    });

    // Generate a unique ID for this conversion job
    const jobId = crypto.randomUUID();
    
    // Current timestamp (expiration time)
    const timestamp = Math.floor(Date.now() / 1000) + 3600; // 1 hour validity
    
    // Create the CloudConvert job parameters
    const jobParameters = {
      tasks: {
        "import-1": {
          operation: "import/upload"
        },
        "task-1": {
          operation: "convert",
          input: "import-1",
          output_format: "mp3",
          audio_codec: "mp3",
          audio_bitrate: 64,        // Reduced to 64kbps
          audio_channels: 1,         // Convert to mono
          audio_frequency: 22050,    // Lower sample rate
          normalize: true            // Normalize audio levels
        },
        "export-1": {
          operation: "export/url",
          input: "task-1"
        }
      }
    };

    // Convert job parameters to JSON string
    const jobParametersStr = JSON.stringify(jobParameters);
    
    // Create the message to be signed (job parameters + timestamp)
    const message = jobParametersStr + timestamp;
    
    // Generate the signature using HMAC SHA256 with Deno's native crypto
    const key = new TextEncoder().encode(CLOUDCONVERT_SIGNING_SECRET);
    const data = new TextEncoder().encode(message);
    
    // Using crypto.subtle.sign for HMAC SHA-256
    const signature = await crypto.subtle.sign(
      { name: "HMAC", hash: "SHA-256" },
      await crypto.subtle.importKey(
        "raw",
        key,
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      ),
      data
    );
    
    // Convert the signature to hex string
    const signatureHex = Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Encode job parameters for URL
    const encodedJobParameters = encodeURIComponent(jobParametersStr);
    
    // Use the CloudConvert API v2 URL format which is required for upload jobs
    const signedUrl = `https://api.cloudconvert.com/v2/jobs?job=${encodedJobParameters}&expires=${timestamp}&signature=${signatureHex}`;
    
    console.log('CloudConvert signed URL generated successfully');
    console.log('Generated URL:', signedUrl.substring(0, 100) + '...');
    console.log('Generated unique ID:', jobId);

    return new Response(
      JSON.stringify({
        success: true,
        message: "CloudConvert signed URL created successfully",
        signedUrl: signedUrl,
        jobId: jobId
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
