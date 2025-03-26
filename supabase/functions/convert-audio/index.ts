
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

// CloudConvert API key - we'll use this directly for API access
const CLOUDCONVERT_API_KEY = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiIxIiwianRpIjoiMGRkN2QwN2Y0ZTdhMDRlNDE1OTg5MTVkYjNlZjNlMzk2NmQ2YTVmZDZkOWVjMWFhZDc0YWRlYmYwM2MwMGU5ZjRkYzJkNDAzZWRmOGFlZDYiLCJpYXQiOjE3NDMwMDMyNzQuNzQ3NDEsIm5iZiI6MTc0MzAwMzI3NC43NDc0MTMsImV4cCI6NDg5ODY3Njg3NC43NDMxODIsInN1YiI6IjY2ODgxOTU1Iiwic2NvcGVzIjpbInVzZXIud3JpdGUiLCJ1c2VyLnJlYWQiLCJ0YXNrLnJlYWQiLCJ0YXNrLndyaXRlIiwid2ViaG9vay53cml0ZSIsIndlYmhvb2sucmVhZCIsInByZXNldC5yZWFkIiwicHJlc2V0LndyaXRlIl19.eIPKLI6SaHsqN-QHpgYELUbpUGQX_ZpuqA7-_cTwxH_GwPwWaCOV3TDN_Uao2SzbdnGYTWqnqXILZmFyGD_B9-ujEzVOXDZpzZ41o-8xTeBDdAq9mTGzlSSWK0T87hADe9vWjHcAWFpbZ8MUxIGm8jD9nxQnUOGzw5b5lWbBX_NZvRwDWi4Fv4gCQTKR02M2Jmz3Iwx1J_hbihKTR7e_TxTTJaQHkJzKlvOnHYGhK3_5YE6gOnAbPUJBwY-G2eAniIRzE-UOQmqNZ-9PxoBvOzH_t19pYY7AkIOG4v6wXTMOPXHkKlXDzYUHMqTAKqT63qPMz-8m1KhUqxiKTcYjX4wuYg03XjnO9ePnbmqKfNd_7_-rDZaK6FGxcYjd7uzg5XXtUtTeDfcfK5H0AE2qYOdBGBVsIv0T7k1Zn4wJi8ZTwVn_UtLYFj8wxP9uIK7bNqoiDqGLYZmcFy9CDSKr2wj00l1BXJ-TP-6kR2OqGgEAzubRa2fM-WdWN5-OGzMdppyN1XzMzB04pPaAu3FoRYvWHoqd8G6ycNn86L8o6_5eAgjkQNbfChY_VnBYAPHRiMr87ib_0uFiPLXK_cODxWHF7-5c_Vm36smbpDKSWg8eYG4bXrGkh-QzRWTp2Q-g2A0v0H3IZZdF0C60dNpDDp0phYpyvbPe5hqeRlLEkUM"; 

// Enhanced logging for troubleshooting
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

    // Generate a unique ID for this conversion job
    const jobId = crypto.randomUUID();
    logDebug('Generated unique job ID', { jobId });
    
    // Server-side processing mode - get file from storage
    if (processingMode === 'storage' && filePath) {
      logDebug('Using server-side storage processing mode with CloudConvert API', { filePath });
      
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
        
        // Step 3: Create a job in CloudConvert using their API - now we're using direct API calls
        const cloudConvertImportJob = {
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
        
        logDebug('Creating job in CloudConvert', { job: cloudConvertImportJob });
        
        // Create the job
        const jobResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(cloudConvertImportJob)
        });
        
        if (!jobResponse.ok) {
          const errorText = await jobResponse.text();
          logDebug('Error creating job in CloudConvert', { 
            status: jobResponse.status, 
            error: errorText 
          });
          throw new Error(`Failed to create job in CloudConvert: ${jobResponse.status} ${errorText}`);
        }
        
        const jobData = await jobResponse.json();
        logDebug('Job created successfully in CloudConvert', { jobId: jobData.data.id });
        
        // Step 4: Poll the job status until it's complete
        const maxAttempts = 60;
        let attempts = 0;
        let convertedFileUrl = null;
        let isJobComplete = false;
        
        while (!isJobComplete && attempts < maxAttempts) {
          attempts++;
          await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second between checks
          
          const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobData.data.id}`, {
            headers: {
              'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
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
          logDebug('Job status', { 
            status: statusData.data.status,
            attempt: attempts
          });
          
          if (statusData.data.status === 'finished') {
            isJobComplete = true;
            
            // Find the export task
            const exportTask = Object.values(statusData.data.tasks).find((task: any) => 
              task.operation === 'export/url' && task.status === 'finished'
            ) as any;
            
            if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
              convertedFileUrl = exportTask.result.files[0].url;
              logDebug('Found download URL in job result', { url: convertedFileUrl });
            } else {
              logDebug('No download URL found in finished job');
            }
          } else if (statusData.data.status === 'error') {
            const errorTask = Object.values(statusData.data.tasks).find((task: any) => task.status === 'error') as any;
            const errorMessage = errorTask ? errorTask.message : 'Unknown error';
            logDebug('Job failed with error', { error: errorMessage });
            throw new Error(`CloudConvert job failed: ${errorMessage}`);
          }
        }
        
        if (!convertedFileUrl) {
          logDebug('Max attempts reached or job completed but no download URL found');
          throw new Error('Could not find download URL after maximum attempts');
        }
        
        // Step 5: Download the converted file
        logDebug('Downloading converted file', { url: convertedFileUrl });
        const convertedFileResponse = await fetch(convertedFileUrl);
        
        if (!convertedFileResponse.ok) {
          logDebug('Error downloading converted file', { 
            status: convertedFileResponse.status,
            statusText: convertedFileResponse.statusText
          });
          throw new Error(`Failed to download converted file: ${convertedFileResponse.status} ${convertedFileResponse.statusText}`);
        }
        
        // Step 6: Get the file as ArrayBuffer and convert to base64
        const fileBuffer = await convertedFileResponse.arrayBuffer();
        const base64Data = base64Encode(new Uint8Array(fileBuffer));
        
        logDebug('File conversion and download complete', { 
          base64Length: base64Data.length,
          estimatedSize: `${(base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
        });
        
        // Step 7: Clean up the temporary file from storage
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
            message: "CloudConvert processing complete",
            base64Data: base64Data,
            jobId: jobId
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
        
      } catch (storageError: any) {
        logDebug('Error in storage processing mode', { error: storageError.message });
        throw new Error(`Storage processing failed: ${storageError.message}`);
      }
    } else {
      // Client-side mode - direct upload to CloudConvert
      logDebug('Using client-side direct upload mode');
      
      // Create a CloudConvert API client-side upload job
      const clientSideJob = {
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
      
      logDebug('Creating client-side upload job in CloudConvert');
      
      // Create the job
      const jobResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(clientSideJob)
      });
      
      if (!jobResponse.ok) {
        const errorText = await jobResponse.text();
        logDebug('Error creating client-side job in CloudConvert', { 
          status: jobResponse.status, 
          error: errorText 
        });
        throw new Error(`Failed to create client-side job in CloudConvert: ${jobResponse.status} ${errorText}`);
      }
      
      const jobData = await jobResponse.json();
      logDebug('Client-side job created successfully', { jobId: jobData.data.id });
      
      // Find the upload task
      const uploadTask = Object.values(jobData.data.tasks).find((task: any) => 
        task.operation === 'import/upload' && task.status === 'waiting'
      ) as any;
      
      if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
        logDebug('No upload form found in job result');
        throw new Error('Could not find upload form in CloudConvert job');
      }
      
      const uploadForm = uploadTask.result.form;
      
      logDebug('Got upload form from CloudConvert', { 
        url: uploadForm.url,
        parameters: Object.keys(uploadForm.parameters)
      });
      
      return new Response(
        JSON.stringify({
          success: true,
          message: "CloudConvert client-side job created successfully",
          uploadForm: uploadForm,
          jobId: jobData.data.id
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
