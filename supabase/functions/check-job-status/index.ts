
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import * as hmac from "https://deno.land/std@0.208.0/crypto/hmac.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert signing secret for checking job status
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

// Generate signature using HMAC SHA256
async function generateSignature(jobJson: string) {
  const key = new TextEncoder().encode(CLOUDCONVERT_SIGNING_SECRET);
  const message = new TextEncoder().encode(jobJson);
  
  const hmacSignature = await hmac.create("SHA-256", key, message);
  const signature = new Uint8Array(hmacSignature);
  
  // Convert to hex string
  const signatureHex = Array.from(signature)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  return signatureHex;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    logDebug("Check job status function called");
    const { jobId, downloadUrl } = await req.json();
    
    // If we have a direct download URL, we can just check if it's valid
    if (downloadUrl) {
      try {
        const response = await fetch(downloadUrl, { method: 'HEAD' });
        if (response.ok) {
          return new Response(
            JSON.stringify({
              success: true,
              status: 'completed',
              downloadUrl
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        } else {
          return new Response(
            JSON.stringify({
              success: false,
              status: 'failed',
              error: `Download URL is not valid: ${response.status} ${response.statusText}`
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } catch (error) {
        return new Response(
          JSON.stringify({
            success: false,
            status: 'failed',
            error: `Error checking download URL: ${error.message}`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }
    
    // If we have a job ID, check with CloudConvert using signed URL approach
    if (jobId) {
      try {
        logDebug("Checking job status with CloudConvert", { jobId });
        
        // Create a job definition to check status
        const jobDefinition = {
          operation: "jobs/show",
          job_id: jobId
        };
        
        // Stringify the job definition with no whitespace
        const jobJson = JSON.stringify(jobDefinition);
        
        // Generate the signature
        const signature = await generateSignature(jobJson);
        
        // URL encode the job definition
        const encodedJob = encodeURIComponent(jobJson);
        
        // Create the signed URL with the signature
        const signedUrl = `https://api.cloudconvert.com/v2/jobs/${jobId}?s=${signature}`;
        
        logDebug('CloudConvert signed status URL generated', { url: signedUrl });
        
        // Fetch the job status
        const statusResponse = await fetch(signedUrl);
        
        if (!statusResponse.ok) {
          const errorText = await statusResponse.text();
          logDebug('Error checking job status', { 
            status: statusResponse.status, 
            error: errorText 
          });
          
          return new Response(
            JSON.stringify({
              success: false,
              status: 'error',
              error: `Failed to check job status: ${statusResponse.status} ${errorText}`
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        const statusData = await statusResponse.json();
        logDebug('Job status result', { 
          status: statusData.data.status
        });
        
        if (statusData.data.status === 'finished') {
          // Find the export task
          const exportTask = Object.values(statusData.data.tasks).find((task: any) => 
            task.operation === 'export/url' && task.status === 'finished'
          ) as any;
          
          if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
            const fileUrl = exportTask.result.files[0].url;
            logDebug('Found download URL in job result', { url: fileUrl });
            
            return new Response(
              JSON.stringify({
                success: true,
                status: 'completed',
                downloadUrl: fileUrl
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          } else {
            return new Response(
              JSON.stringify({
                success: false,
                status: 'error',
                error: 'Job is finished but no download URL found'
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        } else if (statusData.data.status === 'error') {
          const errorTask = Object.values(statusData.data.tasks).find((task: any) => task.status === 'error') as any;
          const errorMessage = errorTask ? errorTask.message : 'Unknown error';
          
          return new Response(
            JSON.stringify({
              success: false,
              status: 'failed',
              error: `Job failed: ${errorMessage}`
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        } else {
          // Job is still processing
          return new Response(
            JSON.stringify({
              success: true,
              status: 'processing',
              progress: statusData.data.status
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } catch (error) {
        logDebug("Error checking job status", { error: error.message });
        
        return new Response(
          JSON.stringify({
            success: false,
            status: 'error',
            error: `Error checking job status: ${error.message}`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }
    
    return new Response(
      JSON.stringify({
        success: false,
        status: 'error',
        error: 'Either jobId or downloadUrl must be provided'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    logDebug("Error in check-job-status function:", { error: error.message });
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
