
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert configuration
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('get-processed-segment function invoked at:', new Date().toISOString());
    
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
      throw new Error('jobId is required');
    }

    console.log('Checking job status for job:', jobId);

    // Poll for job completion
    let exportUrl = null;
    const pollStart = Date.now();
    const pollTimeout = 120000; // 2 minutes timeout

    while (!exportUrl && Date.now() - pollStart < pollTimeout) {
      // Check job status
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
        }
      });

      if (!statusResponse.ok) {
        console.error('Error checking job status:', await statusResponse.text());
        await new Promise(resolve => setTimeout(resolve, 3000));
        continue;
      }

      const statusResult = await statusResponse.json();
      console.log('Job status:', statusResult.data.status);

      // Find the export task
      const exportTask = statusResult.data.tasks.find((task: any) => task.name === 'export-my-file');
      if (exportTask && exportTask.status === 'finished' && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
        exportUrl = exportTask.result.files[0].url;
        break;
      } else if (statusResult.data.status === 'error') {
        throw new Error(`Job failed: ${JSON.stringify(statusResult.data.message || 'Unknown error')}`);
      }
      
      // Wait before polling again
      await new Promise(resolve => setTimeout(resolve, 3000));
    }

    if (!exportUrl) {
      throw new Error('Timed out waiting for file conversion');
    }

    console.log('Job completed successfully, export URL:', exportUrl);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Segment processed successfully",
        downloadUrl: exportUrl,
        jobId
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in get-processed-segment function:', error);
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
