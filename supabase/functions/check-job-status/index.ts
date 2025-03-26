
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.208.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('check-job-status function invoked');
    
    // Verify CloudConvert API key is available
    const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');
    if (!CLOUDCONVERT_API_KEY) {
      console.error('CLOUDCONVERT_API_KEY is not set in environment variables');
      throw new Error('CloudConvert API key is not configured');
    } else {
      console.log('CloudConvert API key is available');
    }
    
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
      throw new Error('Job ID is required');
    }
    
    console.log(`Checking status for job: ${jobId}`);
    
    // Check the status of the job with CloudConvert using API v2
    const response = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
      }
    });
    
    console.log('CloudConvert API response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`CloudConvert API error (${response.status}):`, errorText);
      throw new Error(`CloudConvert API error: ${response.status} ${errorText}`);
    }
    
    const jobData = await response.json();
    console.log('Job status retrieved:', {
      jobId,
      status: jobData.data?.status,
      taskCount: jobData.data?.tasks?.length || 0
    });
    
    // Check if the job is completed and we have the export task
    let downloadUrl = null;
    let jobComplete = jobData.data?.status === 'finished';
    
    if (jobComplete) {
      // Find the export task
      const exportTask = jobData.data.tasks.find(task => 
        task.operation === 'export/url' && task.status === 'finished'
      );
      
      if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
        downloadUrl = exportTask.result.files[0].url;
        console.log('Found download URL:', downloadUrl);
      } else {
        console.log('Export task not found or not finished yet');
        jobComplete = false;
      }
    }
    
    // Log detailed tasks status for debugging
    if (jobData.data?.tasks) {
      console.log('Task status details:');
      jobData.data.tasks.forEach((task: any, index: number) => {
        console.log(`Task ${index + 1}: ${task.operation}, status: ${task.status}`);
      });
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        status: jobData.data?.status,
        complete: jobComplete,
        downloadUrl,
        jobData: jobData.data
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error: any) {
    console.error('Error checking job status:', error);
    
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
