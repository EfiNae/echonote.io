
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the native crypto module for encoding
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"
import { createHmac } from "https://deno.land/std@0.208.0/crypto/mod.ts"
import { toHashString } from "https://deno.land/std@0.208.0/crypto/to_hash_string.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert API configuration
const CLOUDCONVERT_BASE_URL = 'https://sync.api.cloudconvert.com';
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY') || '';
const CLOUDCONVERT_SIGNING_SECRET = Deno.env.get('CLOUDCONVERT_SIGNING_SECRET') || '';

// Function to sign the payload for CloudConvert
async function signPayload(payload: any): Promise<string> {
  // Create a JSON string from the payload
  const jsonPayload = JSON.stringify(payload);
  
  // Create an HMAC-SHA256 signature using the signing secret
  const key = new TextEncoder().encode(CLOUDCONVERT_SIGNING_SECRET);
  const message = new TextEncoder().encode(jsonPayload);
  const hmac = await createHmac("sha256", key);
  await hmac.update(message);
  const signature = toHashString(await hmac.digest());
  
  console.log('Generated signature for payload:', signature);
  return signature;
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

    console.log('Processing file conversion request:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 0
    });

    // Extract the base64 data if it includes the data URL prefix
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData;

    // Generate a unique job ID
    const jobId = crypto.randomUUID();
    console.log('Generated job ID:', jobId);
    
    // Create payload for the CloudConvert API
    const payload = {
      tasks: {
        upload_task: {
          operation: "import/upload"
        },
        convert_task: {
          operation: "convert",
          input: "upload_task",
          output_format: "mp3",
          engine: "ffmpeg",
          options: {
            audio_codec: "mp3",
            audio_bitrate: "64k",
            audio_channels: 1,
            audio_frequency: 22050,
            normalize: true
          }
        },
        export_task: {
          operation: "export/url",
          input: "convert_task"
        }
      },
      tag: jobId
    };
    
    // Sign the payload
    const signature = await signPayload(payload);
    
    console.log('Creating CloudConvert job with signed payload...');
    
    // Call the CloudConvert API to create the job
    const jobResponse = await fetch(`${CLOUDCONVERT_BASE_URL}/v2/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
        'Webhook-Signature': signature
      },
      body: JSON.stringify(payload)
    });
    
    if (!jobResponse.ok) {
      const errorText = await jobResponse.text();
      console.error('CloudConvert job creation failed:', errorText);
      throw new Error(`Failed to create CloudConvert job: ${jobResponse.status} ${jobResponse.statusText} - ${errorText}`);
    }
    
    const jobData = await jobResponse.json();
    console.log('CloudConvert job created:', JSON.stringify(jobData));
    
    // Get the upload task details
    const uploadTask = jobData.data.tasks.find((task: any) => task.name === 'upload_task');
    if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
      throw new Error('No upload form received from CloudConvert');
    }
    
    const uploadUrl = uploadTask.result.form.url;
    const uploadFormData = uploadTask.result.form.parameters;
    
    console.log('Returning CloudConvert upload details:', {
      uploadUrl: uploadUrl,
      hasFormParams: Object.keys(uploadFormData).length > 0,
      jobId: jobId
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "CloudConvert job created successfully",
        uploadUrl: uploadUrl,
        uploadFormData: uploadFormData,
        fileData: base64Data,
        jobId: jobId,
        jobInfo: jobData.data
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in convert-audio function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `CloudConvert process failed: ${error.message || 'Unknown error'}`,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
