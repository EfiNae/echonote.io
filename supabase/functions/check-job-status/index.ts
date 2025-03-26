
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
    const jobStatusUrl = `https://api.cloudconvert.com/v2/jobs/${jobId}`;
    
    try {
      const response = await fetch(jobStatusUrl);
      
      if (!response.ok) {
        logDebug('Error fetching job status API', { 
          status: response.status, 
          statusText: response.statusText 
        });
        
        // If API check fails, try to check the status page
        const jobStatusPageUrl = `https://cloudconvert.com/jobs/${jobId}`;
        const pageResponse = await fetch(jobStatusPageUrl);
        
        if (!pageResponse.ok) {
          throw new Error(`Failed to fetch job status: ${pageResponse.status} ${pageResponse.statusText}`);
        }
        
        // Parse the HTML response to extract job status
        const htmlContent = await pageResponse.text();
        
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
        
        logDebug('Job status determined from page', { status, jobId });
        
        return new Response(
          JSON.stringify({
            status,
            downloadUrl,
            jobId
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      // Parse the API response
      const responseData = await response.json();
      logDebug('CloudConvert API response', responseData);
      
      // Extract the relevant data
      const status = responseData.data.status;
      let downloadUrl = null;
      
      // If completed, try to get the download URL
      if (status === 'finished') {
        // Find export task
        const exportTask = responseData.data.tasks.find(task => task.operation === 'export/url');
        if (exportTask && exportTask.result && exportTask.result.files) {
          downloadUrl = exportTask.result.files[0].url;
        }
      }
      
      return new Response(
        JSON.stringify({
          status: status === 'finished' ? 'completed' : status,
          downloadUrl,
          jobId
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (fetchError) {
      logDebug('Error fetching job status', { error: fetchError });
      
      return new Response(
        JSON.stringify({
          status: 'error',
          error: `Failed to check job status: ${fetchError.message}`,
          jobId
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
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
