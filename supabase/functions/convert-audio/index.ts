
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the native crypto module instead of the specific imports
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Create a Supabase client with the service role key for storage access
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// Hardcode the signing secret with the exact value provided by the user
const CLOUDCONVERT_SIGNING_SECRET = "8JVKeKr38vfXj9qWRAGq8dmc4XiFiIO6"; 

// Add enhanced logging for troubleshooting
function logDebug(message: string, data?: any) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    message,
    ...(data && { data })
  };
  console.log(JSON.stringify(logEntry));
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logDebug('convert-audio function invoked');
    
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

    logDebug('Using signing secret', { secret: CLOUDCONVERT_SIGNING_SECRET.substring(0, 3) + '...' });
    
    // Generate a unique ID for this conversion job
    const jobId = crypto.randomUUID();
    logDebug('Generated unique job ID', { jobId });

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

    // Current timestamp (expiration time)
    const timestamp = Math.floor(Date.now() / 1000) + 3600; // 1 hour validity
    
    // Server-side processing mode - get file from storage
    if (processingMode === 'storage' && filePath) {
      logDebug('Using server-side storage processing mode', { filePath });
      
      try {
        // Download the file from Supabase storage
        logDebug('Downloading file from Supabase storage', { bucket: 'temp_audio', path: filePath });
        const { data: fileData, error: downloadError } = await supabaseAdmin
          .storage
          .from('temp_audio')
          .download(filePath);
          
        if (downloadError) {
          logDebug('Error downloading file from storage', { error: downloadError });
          throw new Error(`Failed to download file from storage: ${downloadError.message}`);
        }
        
        if (!fileData) {
          logDebug('No file data received from storage');
          throw new Error('Could not retrieve file data from storage');
        }
        
        logDebug('File downloaded successfully from storage', { 
          fileSize: fileData.size,
          contentType: fileData.type
        });
        
        // Create direct access to the CloudConvert API - using the official API
        // This bypasses browser CORS issues since we're on the server
        logDebug('Creating CloudConvert job via API');
        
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
          
        logDebug('Created signature for CloudConvert job', { signatureHex: signatureHex.substring(0, 10) + '...' });
        
        // Create the CloudConvert job using their API
        const apiResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CLOUDCONVERT_SIGNING_SECRET}`
          },
          body: jobParametersStr
        });
        
        if (!apiResponse.ok) {
          const errorText = await apiResponse.text();
          logDebug('Error response from CloudConvert API', { 
            status: apiResponse.status,
            statusText: apiResponse.statusText,
            body: errorText
          });
          throw new Error(`CloudConvert API error: ${apiResponse.status} ${apiResponse.statusText}`);
        }
        
        const jobResponse = await apiResponse.json();
        logDebug('CloudConvert job created successfully', { 
          jobId: jobResponse.data.id,
          tasks: jobResponse.data.tasks.map(t => ({ id: t.id, operation: t.operation }))
        });
        
        // Find the upload task and get the upload URL
        const uploadTask = jobResponse.data.tasks.find(task => task.operation === 'import/upload');
        if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
          logDebug('No upload URL found in job response', { jobResponse });
          throw new Error('No upload URL found in CloudConvert job response');
        }
        
        const uploadUrl = uploadTask.result.form.url;
        const uploadFormData = new FormData();
        
        // Add all the fields from the form
        Object.entries(uploadTask.result.form.parameters).forEach(([key, value]) => {
          uploadFormData.append(key, value as string);
        });
        
        // Add the file to the form
        uploadFormData.append('file', new File([fileData], fileName, { type: fileType }));
        
        logDebug('Uploading file to CloudConvert', { 
          uploadUrl: uploadUrl.substring(0, 30) + '...',
          formDataKeys: Object.keys(uploadTask.result.form.parameters)
        });
        
        // Upload the file to CloudConvert
        const uploadResponse = await fetch(uploadUrl, {
          method: 'POST',
          body: uploadFormData
        });
        
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          logDebug('Error uploading file to CloudConvert', { 
            status: uploadResponse.status,
            statusText: uploadResponse.statusText,
            body: errorText
          });
          throw new Error(`File upload to CloudConvert failed: ${uploadResponse.status} ${uploadResponse.statusText}`);
        }
        
        logDebug('File uploaded successfully to CloudConvert', { uploadResponseStatus: uploadResponse.status });
        
        // Wait for the job to complete - poll the job status
        logDebug('Waiting for conversion job to complete', { jobId: jobResponse.data.id });
        let jobComplete = false;
        let jobResult = null;
        let attempts = 0;
        const MAX_ATTEMPTS = 30;
        
        while (!jobComplete && attempts < MAX_ATTEMPTS) {
          attempts++;
          await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds between checks
          
          const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobResponse.data.id}`, {
            headers: {
              'Authorization': `Bearer ${CLOUDCONVERT_SIGNING_SECRET}`
            }
          });
          
          if (!statusResponse.ok) {
            logDebug('Error checking job status', { 
              status: statusResponse.status,
              attempt: attempts
            });
            continue;
          }
          
          const statusData = await statusResponse.json();
          logDebug('Job status check', { 
            attempt: attempts,
            status: statusData.data.status,
            tasks: statusData.data.tasks.map(t => ({ id: t.id, operation: t.operation, status: t.status }))
          });
          
          if (statusData.data.status === 'finished') {
            jobComplete = true;
            
            // Find the export task to get the download URL
            const exportTask = statusData.data.tasks.find(task => task.operation === 'export/url');
            if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
              jobResult = exportTask.result.files[0].url;
              logDebug('Found download URL', { url: jobResult.substring(0, 30) + '...' });
            } else {
              logDebug('Export task complete but no files found', { exportTask });
              throw new Error('No files found in completed export task');
            }
          } else if (statusData.data.status === 'error') {
            logDebug('Job failed', { 
              status: statusData.data.status,
              errors: statusData.data.errors || []
            });
            throw new Error('CloudConvert job failed: ' + JSON.stringify(statusData.data.errors || []));
          }
        }
        
        if (!jobResult) {
          logDebug('No download URL found after job completion');
          throw new Error('No download URL found after job completion');
        }
        
        // Download the converted file
        logDebug('Downloading converted file', { url: jobResult.substring(0, 30) + '...' });
        const convertedFileResponse = await fetch(jobResult);
        
        if (!convertedFileResponse.ok) {
          logDebug('Error downloading converted file', { 
            status: convertedFileResponse.status,
            statusText: convertedFileResponse.statusText
          });
          throw new Error(`Failed to download converted file: ${convertedFileResponse.status} ${convertedFileResponse.statusText}`);
        }
        
        // Get the file as ArrayBuffer and convert to base64
        const fileBuffer = await convertedFileResponse.arrayBuffer();
        const base64Data = base64Encode(new Uint8Array(fileBuffer));
        
        logDebug('File conversion and download complete', { 
          base64Length: base64Data.length,
          estimatedSize: `${(base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
        });
        
        // Clean up the temporary file from storage
        try {
          const { error: deleteError } = await supabaseAdmin
            .storage
            .from('temp_audio')
            .remove([filePath]);
          
          if (deleteError) {
            console.warn('Warning: Could not delete temporary file:', deleteError);
          }
        } catch (cleanupError) {
          console.warn('Warning: Error during file cleanup:', cleanupError);
        }
        
        // Return the base64 data
        return new Response(
          JSON.stringify({
            success: true,
            message: "CloudConvert server-side processing complete",
            base64Data: base64Data,
            jobId: jobResponse.data.id
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
        
      } catch (storageError: any) {
        logDebug('Error in storage processing mode', { error: storageError.message });
        throw new Error(`Storage processing failed: ${storageError.message}`);
      }
    } else {
      // Legacy client-side mode (Signed URL generation for client-side upload)
      logDebug('Using legacy client-side signed URL mode');
      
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
      
      // Create the CloudConvert signed URL
      const signedUrl = `https://cloudconvert.com/convert?job=${encodedJobParameters}&expires=${timestamp}&signature=${signatureHex}`;
      
      logDebug('CloudConvert signed URL generated successfully', { 
        url: signedUrl.substring(0, 100) + '...',
        jobId
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: "CloudConvert signed URL created successfully",
          signedUrl: signedUrl,
          jobId: jobId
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
