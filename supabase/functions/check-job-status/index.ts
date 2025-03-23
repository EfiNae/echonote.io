
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { HmacSha256 } from "https://deno.land/std@0.208.0/hash/hmac/sha256.ts";

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert signing configuration
const CLOUDCONVERT_SIGNING_SECRET = "j4RVT5iDuOS6r35q2aKhnM7wm9XRVjln";
const CLOUDCONVERT_API_URL = "https://api.cloudconvert.com/v2";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[check-job-status] Function invoked');
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('[check-job-status] Request body:', JSON.stringify(body));
    } catch (err) {
      console.error('[check-job-status] Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { jobId, exportTaskId } = body || {};
    
    if (!jobId || !exportTaskId) {
      console.error('[check-job-status] Missing job ID or export task ID in request');
      throw new Error('Job ID and export task ID are required');
    }

    console.log('[check-job-status] Checking job status:', { jobId, exportTaskId });
    
    // Create a payload to check job status
    const payload = JSON.stringify({ job_id: jobId });
    
    // Sign the payload with HMAC-SHA256
    const encoder = new TextEncoder();
    const secretKey = encoder.encode(CLOUDCONVERT_SIGNING_SECRET);
    const message = encoder.encode(payload);
    const hmac = new HmacSha256(secretKey);
    hmac.update(message);
    const signature = hmac.hex();
    
    // Check the job status
    const statusResponse = await fetch(`${CLOUDCONVERT_API_URL}/jobs/${jobId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${signature}`
      }
    });
    
    if (!statusResponse.ok) {
      const errorText = await statusResponse.text();
      console.error('[check-job-status] Job status check failed:', errorText);
      throw new Error(`Failed to check job status: ${statusResponse.status} ${statusResponse.statusText}. ${errorText}`);
    }
    
    const statusData = await statusResponse.json();
    console.log('[check-job-status] Job status response:', {
      id: statusData.data.id,
      status: statusData.data.status,
      tasks: Object.keys(statusData.data.tasks).length
    });
    
    // Find the export task to check if it's completed
    const exportTask = statusData.data.tasks[exportTaskId];
    if (!exportTask) {
      console.error('[check-job-status] Export task not found in job data');
      throw new Error(`Export task ${exportTaskId} not found in job data`);
    }
    
    const taskStatus = exportTask.status;
    console.log('[check-job-status] Export task status:', taskStatus);
    
    let fileReady = false;
    let downloadUrl = null;
    
    if (taskStatus === 'finished') {
      fileReady = true;
      downloadUrl = exportTask.result.files[0].url;
      console.log('[check-job-status] File is ready for download at:', downloadUrl);
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        jobId: jobId,
        status: statusData.data.status,
        taskStatus: taskStatus,
        fileReady: fileReady,
        downloadUrl: downloadUrl
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('[check-job-status] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `Job status check failed: ${error.message || 'Unknown error'}`,
        stack: error.stack,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
