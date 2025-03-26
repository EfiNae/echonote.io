
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert API key for checking job status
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
    
    // If we have a job ID, check with CloudConvert API
    if (jobId) {
      try {
        logDebug("Checking job status with CloudConvert API", { jobId });
        
        const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
          headers: {
            'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
          }
        });
        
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
