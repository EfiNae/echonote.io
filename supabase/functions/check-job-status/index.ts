
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { delay } from "https://deno.land/std@0.208.0/async/delay.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert API configuration
const CLOUDCONVERT_BASE_URL = 'https://sync.api.cloudconvert.com';
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY') || '';

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('check-job-status function invoked');
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed:', body);
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { jobId } = body || {};
    
    if (!jobId) {
      console.error('No job ID provided in request');
      throw new Error('No job ID provided');
    }

    console.log('Checking status of job:', jobId);
    
    // Maximum number of attempts and delay between attempts (in ms)
    const maxAttempts = 30;  // Allow up to 30 attempts
    const pollDelay = 2000;  // 2 seconds between attempts
    
    let downloadUrl = null;
    let attempts = 0;
    
    while (attempts < maxAttempts && !downloadUrl) {
      attempts++;
      console.log(`Attempt ${attempts}/${maxAttempts} to check job status...`);
      
      // Call the CloudConvert API to check the job status
      const jobResponse = await fetch(`${CLOUDCONVERT_BASE_URL}/v2/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
        }
      });
      
      if (!jobResponse.ok) {
        const errorText = await jobResponse.text();
        console.error(`CloudConvert job status check failed (attempt ${attempts}):`, errorText);
        if (jobResponse.status === 404) {
          throw new Error(`Job not found: ${jobId}`);
        }
        if (jobResponse.status === 401 || jobResponse.status === 403) {
          throw new Error('Authentication failed with CloudConvert API');
        }
        // For other errors, continue trying
        await delay(pollDelay);
        continue;
      }
      
      const jobData = await jobResponse.json();
      console.log(`Job status (attempt ${attempts}):`, JSON.stringify(jobData.data.status));
      
      // Check if the job is complete and has an export task
      const exportTask = jobData.data.tasks.find((task: any) => task.operation === "export/url" && task.status === "finished");
      
      if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
        downloadUrl = exportTask.result.files[0].url;
        console.log('Found download URL:', downloadUrl);
        break;
      }
      
      // Check if all tasks have failed, if so, stop polling
      const allTasksFailed = jobData.data.tasks.every((task: any) => task.status === "error");
      if (allTasksFailed) {
        throw new Error('All conversion tasks failed');
      }
      
      // If job is still processing, wait and try again
      console.log('Job still processing, waiting before next check...');
      await delay(pollDelay);
    }
    
    if (!downloadUrl) {
      throw new Error(`Failed to get download URL after ${maxAttempts} attempts. Job may still be processing.`);
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        downloadUrl: downloadUrl,
        jobId: jobId
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in check-job-status function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `Job status check failed: ${error.message || 'Unknown error'}`,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
