
// Import necessary modules
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert API key from environment variable
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');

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
      console.error('No jobId provided in request');
      throw new Error('No jobId provided');
    }

    if (!CLOUDCONVERT_API_KEY) {
      throw new Error('CloudConvert API key not configured');
    }

    console.log('Checking status for job:', jobId);

    // Check job status using the CloudConvert API
    const apiUrl = `https://api.cloudconvert.com/v2/jobs/${jobId}`;
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('CloudConvert job status error:', errorText);
      throw new Error(`CloudConvert job status check failed: ${errorText}`);
    }

    const result = await response.json();
    console.log('CloudConvert job status:', result.data.status);

    // Check if the job is finished and get the exported file URL
    let exportUrl = null;
    let status = result.data.status;
    let message = '';

    if (status === 'finished') {
      const exportTask = result.data.tasks.find((task: any) => task.operation === 'export/url');
      if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
        exportUrl = exportTask.result.files[0].url;
        console.log('Export URL found:', exportUrl);
      } else {
        status = 'error';
        message = 'Export task or file URL not found in completed job';
        console.error(message);
      }
    } else if (status === 'error') {
      // Find error messages in tasks
      for (const task of result.data.tasks) {
        if (task.status === 'error' && task.message) {
          message += `${task.name}: ${task.message}\n`;
        }
      }
      console.error('Job failed with errors:', message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        jobId: jobId,
        status: status,
        exportUrl: exportUrl,
        message: message
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in check-job-status function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
