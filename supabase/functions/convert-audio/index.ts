
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the native crypto module instead of the specific imports
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { encodeBase64 } from "https://deno.land/std@0.208.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Create a Supabase client with the service role key for storage access
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// CloudConvert signing secret - we'll use this for generating signed URLs
const CLOUDCONVERT_SIGNING_SECRET = "8JVKeKr38vfXj9qWRAGq8dmc4XiFiIO6";

// Enhanced logging for troubleshooting
function logDebug(message: string, data?: any) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    message,
    ...(data && { data })
  };
  console.log(JSON.stringify(logEntry));
}

// Generate signature using native Deno crypto instead of the hmac module
async function generateSignature(jobJson: string) {
  const encoder = new TextEncoder();
  const key = encoder.encode(CLOUDCONVERT_SIGNING_SECRET);
  const message = encoder.encode(jobJson);
  
  // Use the native crypto.subtle.sign instead of the hmac module
  const signature = await crypto.subtle.sign(
    { name: "HMAC", hash: "SHA-256" }, 
    await crypto.subtle.importKey(
      "raw", 
      key,
      { name: "HMAC", hash: "SHA-256" },
      false, 
      ["sign"]
    ),
    message
  );
  
  // Convert to hex string
  const signatureHex = Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  logDebug('Created signature for CloudConvert job', { signatureHex });
  return signatureHex;
}

// Create a signed CloudConvert URL
async function createSignedCloudConvertUrl(jobDefinition: any) {
  // Stringify the job definition with no whitespace
  const jobJson = JSON.stringify(jobDefinition);
  
  // Generate the signature
  const signature = await generateSignature(jobJson);
  
  // URL encode the job definition
  const encodedJob = encodeURIComponent(jobJson);
  
  // Create the signed URL with the signature
  const signedUrl = `https://cloudconvert.com/convert?job=${encodedJob}&s=${signature}`;
  
  logDebug('CloudConvert signed URL generated', { url: signedUrl.substring(0, 100) + '...' });
  return signedUrl;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logDebug('convert-audio function invoked');
    logDebug('Using signing secret', { secret: CLOUDCONVERT_SIGNING_SECRET.substring(0, 5) + '...' });
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      logDebug('Request body successfully parsed', body);
    } catch (err) {
      logDebug('Error parsing request body', { error: err });
      throw new Error('Invalid request body format');
    }
    
    const { fileName, fileType, filePath, processingMode } = body || {};
    
    if (!fileName) {
      logDebug('No file name provided in request');
      throw new Error('No file name provided');
    }

    // Generate a unique ID for this conversion job
    const jobId = crypto.randomUUID();
    logDebug('Generated unique job ID', { jobId });
    
    // Server-side processing mode - get file from storage
    if (processingMode === 'storage' && filePath) {
      logDebug('Using server-side storage processing mode with Signed URL approach', { filePath });
      
      try {
        // Step 1: Verify the file exists in storage
        const { data: fileExists, error: checkError } = await supabaseAdmin
          .storage
          .from('temp_audio')
          .list(filePath.split('/').slice(0, -1).join('/'), {
            limit: 100,
            offset: 0,
            search: filePath.split('/').pop()
          });
          
        if (checkError) {
          logDebug('Error checking if file exists', { error: checkError });
          throw new Error(`Failed to check if file exists: ${checkError.message}`);
        }
        
        const fileFound = fileExists && fileExists.length > 0 && 
                         fileExists.some(f => `${filePath.split('/').slice(0, -1).join('/')}/${f.name}` === filePath);
        
        if (!fileFound) {
          logDebug('File not found in storage', { filePath });
          throw new Error(`File not found in storage: ${filePath}`);
        }
        
        logDebug('File found in storage', { filePath });
        
        // Step 2: Generate a signed URL for the file that CloudConvert can access
        const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin
          .storage
          .from('temp_audio')
          .createSignedUrl(filePath, 60 * 5); // 5 minutes validity
          
        if (signedUrlError || !signedUrlData) {
          logDebug('Error generating signed URL', { error: signedUrlError });
          throw new Error(`Failed to generate signed URL: ${signedUrlError?.message || 'Unknown error'}`);
        }
        
        const fileUrl = signedUrlData.signedUrl;
        logDebug('Generated signed URL for file', { url: fileUrl });
        
        // Step 3: Create a job definition for CloudConvert
        const jobDefinition = {
          tasks: {
            'import-1': {
              operation: 'import/url',
              url: fileUrl,
              filename: fileName
            },
            'task-1': {
              operation: 'convert',
              input: 'import-1',
              output_format: 'mp3',
              audio_codec: 'mp3',
              audio_bitrate: 64,        // Reduced to 64kbps - good enough for speech
              audio_channels: 1,         // Convert to mono
              audio_frequency: 22050,    // Lower sample rate - sufficient for speech
              normalize: true            // Normalize audio levels
            },
            'export-1': {
              operation: 'export/url',
              input: 'task-1'
            }
          }
        };
        
        // Step 4: Create a signed CloudConvert URL
        const signedCloudConvertUrl = await createSignedCloudConvertUrl(jobDefinition);
        
        // Step 5: Fetch the CloudConvert form page to initiate the job
        logDebug('Fetching CloudConvert form page from signed URL');
        
        try {
          const formResponse = await fetch(signedCloudConvertUrl);
          
          if (!formResponse.ok) {
            logDebug('Error fetching from signed URL', { 
              status: formResponse.status, 
              statusText: formResponse.statusText 
            });
            throw new Error(`Failed to fetch from signed URL: ${formResponse.status} ${formResponse.statusText}`);
          }
          
          // Step 6: Extract the job ID from the response URL
          const responseUrl = formResponse.url;
          const jobIdMatch = responseUrl.match(/\/jobs\/([a-zA-Z0-9-]+)/);
          
          if (!jobIdMatch || !jobIdMatch[1]) {
            logDebug('Could not extract job ID from response URL', { responseUrl });
            throw new Error('Could not extract job ID from CloudConvert response');
          }
          
          const cloudConvertJobId = jobIdMatch[1];
          logDebug('Extracted CloudConvert job ID', { cloudConvertJobId });
          
          // Return the job ID
          return new Response(
            JSON.stringify({
              success: true,
              message: "CloudConvert job created successfully",
              jobId: cloudConvertJobId,
              internalJobId: jobId
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        } catch (fetchError) {
          logDebug('Error fetching CloudConvert form', { error: fetchError });
          throw new Error(`Failed to initiate CloudConvert job: ${fetchError.message}`);
        }
      } catch (storageError: any) {
        logDebug('Error in storage processing mode', { error: storageError.message });
        throw new Error(`Storage processing failed: ${storageError.message}`);
      }
    } else {
      // Client-side mode - generate a signed URL for direct upload
      logDebug('Using client-side direct upload mode');
      
      // Create a job definition for CloudConvert with direct file upload
      const jobDefinition = {
        tasks: {
          'import-1': {
            operation: 'import/upload'
          },
          'task-1': {
            operation: 'convert',
            input: 'import-1',
            output_format: 'mp3',
            audio_codec: 'mp3',
            audio_bitrate: 64,
            audio_channels: 1,
            audio_frequency: 22050,
            normalize: true
          },
          'export-1': {
            operation: 'export/url',
            input: 'task-1'
          }
        }
      };
      
      // Create a signed CloudConvert URL
      const signedCloudConvertUrl = await createSignedCloudConvertUrl(jobDefinition);
      
      return new Response(
        JSON.stringify({
          success: true,
          message: "CloudConvert signed URL created successfully",
          signedUrl: signedCloudConvertUrl,
          internalJobId: jobId
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
  } catch (error: any) {
    logDebug('Error in convert-audio function', { 
      error: error.message,
      stack: error.stack
    });
    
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
