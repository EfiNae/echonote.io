
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert API configuration
const CLOUDCONVERT_BASE_URL = 'https://api.cloudconvert.com';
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
      console.log('Request body successfully parsed');
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { jobId } = body || {};
    
    if (!jobId) {
      console.error('No job ID provided in request');
      throw new Error('No job ID provided');
    }

    console.log('Checking job status for jobId:', jobId);
    
    // Poll the CloudConvert API for job status
    let maxAttempts = 12; // Try for up to 12 attempts (about 2 minutes with increasing delay)
    let attempt = 0;
    let downloadUrl = null;
    
    while (attempt < maxAttempts && !downloadUrl) {
      attempt++;
      console.log(`Checking job status, attempt ${attempt} of ${maxAttempts}`);
      
      // Fetch the job status
      const jobResponse = await fetch(`${CLOUDCONVERT_BASE_URL}/v2/jobs/${jobId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!jobResponse.ok) {
        const errorText = await jobResponse.text();
        console.warn(`Job status check failed (attempt ${attempt}):`, errorText);
        
        // If this is the last attempt, throw an error
        if (attempt === maxAttempts) {
          throw new Error(`Failed to get job status: ${jobResponse.status} ${jobResponse.statusText} - ${errorText}`);
        }
      } else {
        const jobData = await jobResponse.json();
        console.log(`Job status (attempt ${attempt}):`, JSON.stringify(jobData.data));
        
        // Look for the export/url task that should have a download URL
        const exportTask = jobData.data.tasks.find((task: any) => 
          task.operation === 'export/url' && task.status === 'finished');
        
        if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
          downloadUrl = exportTask.result.files[0].url;
          console.log('Download URL found:', downloadUrl);
          break;
        }
        
        // Check if all tasks have failed
        const allFailed = jobData.data.tasks.every((task: any) => task.status === 'error');
        if (allFailed) {
          const errors = jobData.data.tasks
            .filter((task: any) => task.status === 'error')
            .map((task: any) => `${task.name}: ${task.message || 'Unknown error'}`)
            .join('; ');
          throw new Error(`All conversion tasks failed: ${errors}`);
        }
      }
      
      // Increase wait time between attempts
      const waitTime = Math.min(1000 * Math.pow(1.5, attempt), 15000); // Max 15 seconds
      console.log(`Waiting ${waitTime}ms before next attempt...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    if (!downloadUrl) {
      throw new Error(`Failed to get download URL after ${maxAttempts} attempts`);
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        downloadUrl: downloadUrl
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
