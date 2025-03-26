
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Better logging to troubleshoot issues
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
    const { jobId } = await req.json();
    
    if (!jobId) {
      return new Response(
        JSON.stringify({ status: 'error', error: 'No job ID provided' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    logDebug('Checking CloudConvert job status', { jobId });
    
    // Check the job status on CloudConvert
    const jobStatusUrl = `https://cloudconvert.com/jobs/${jobId}`;
    const response = await fetch(jobStatusUrl);
    
    if (!response.ok) {
      logDebug('Error fetching job status', { 
        status: response.status, 
        statusText: response.statusText 
      });
      
      return new Response(
        JSON.stringify({
          status: 'error',
          error: `Failed to fetch job status: ${response.status} ${response.statusText}`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Parse the HTML response to extract job status and download URL
    const htmlContent = await response.text();
    
    // Check if the job is completed
    const isCompleted = htmlContent.includes('alert-success') || 
                       htmlContent.includes('The conversion has been completed');
    
    // Check if the job failed
    const isFailed = htmlContent.includes('alert-danger') || 
                    htmlContent.includes('failed');
    
    // Extract the download URL if the job is completed
    let downloadUrl = null;
    if (isCompleted) {
      const downloadUrlMatch = htmlContent.match(/href="(https:\/\/storage\.cloudconvert\.com\/[^"]+)"/);
      if (downloadUrlMatch && downloadUrlMatch[1]) {
        downloadUrl = downloadUrlMatch[1];
        logDebug('Found download URL in HTML response', { downloadUrl });
      }
    }
    
    // Determine job status
    let status;
    if (isCompleted && downloadUrl) {
      status = 'completed';
    } else if (isFailed) {
      status = 'failed';
    } else {
      status = 'processing';
    }
    
    logDebug('Job status determined', { status, jobId });
    
    return new Response(
      JSON.stringify({
        status,
        downloadUrl,
        jobId
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    logDebug('Error checking job status', { error: error.message, stack: error.stack });
    
    return new Response(
      JSON.stringify({
        status: 'error',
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
