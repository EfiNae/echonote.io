
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the correct crypto module for HMAC-SHA256
import { createHash } from "https://deno.land/std@0.208.0/crypto/mod.ts";
// Use the native crypto module for encoding
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert signing configuration
const CLOUDCONVERT_SIGNING_SECRET = "j4RVT5iDuOS6r35q2aKhnM7wm9XRVjln";
const CLOUDCONVERT_API_URL = "https://api.cloudconvert.com/v2";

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
    
    // Create the import/upload job payload
    const uploadJob = {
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
    
    // Sign the payload with HMAC-SHA256
    const payload = JSON.stringify(uploadJob);
    const encoder = new TextEncoder();
    const secretKey = encoder.encode(CLOUDCONVERT_SIGNING_SECRET);
    const message = encoder.encode(payload);
    
    // Use Deno's crypto API for HMAC-SHA256
    const key = await crypto.subtle.importKey(
      "raw", secretKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    
    const signature = await crypto.subtle.sign("HMAC", key, message);
    
    // Convert signature to hex string
    const signatureHex = Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    console.log('[convert-audio] Generated job payload and signature');
    
    // Create a job in CloudConvert
    const jobResponse = await fetch(`${CLOUDCONVERT_API_URL}/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${signatureHex}`
      },
      body: payload
    });
    
    if (!jobResponse.ok) {
      const errorText = await jobResponse.text();
      console.error('[convert-audio] Job creation failed:', errorText);
      throw new Error(`Failed to create CloudConvert job: ${jobResponse.status} ${jobResponse.statusText}. ${errorText}`);
    }
    
    const jobData = await jobResponse.json();
    console.log('[convert-audio] Job created successfully:', jobData.data.id);
    
    // Get the upload URL from the job data
    const uploadTask = Object.values(jobData.data.tasks).find(task => task.operation === 'import/upload');
    if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
      console.error('[convert-audio] Upload task or form data missing in job response');
      throw new Error('Upload form data missing in CloudConvert response');
    }
    
    const uploadUrl = uploadTask.result.form.url;
    const uploadFormData = uploadTask.result.form.parameters;
    
    console.log('[convert-audio] Upload URL and parameters extracted from job:', {
      uploadUrl: uploadUrl,
      formParameters: Object.keys(uploadFormData)
    });
    
    // Find the export task to get the download URL format
    const exportTask = Object.values(jobData.data.tasks).find(task => task.operation === 'export/url');
    if (!exportTask) {
      console.error('[convert-audio] Export task missing in job response');
      throw new Error('Export task missing in CloudConvert response');
    }
    
    // Return the job data, upload URL, and form data
    return new Response(
      JSON.stringify({
        success: true,
        message: "CloudConvert job created",
        jobId: jobData.data.id,
        uploadUrl: uploadUrl,
        uploadFormData: uploadFormData,
        fileData: base64Data,
        exportTaskId: exportTask.id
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
