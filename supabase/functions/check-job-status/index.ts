
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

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
    console.log('[check-job-status] Function invoked at:', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('[check-job-status] Request body successfully parsed');
    } catch (err) {
      console.error('[check-job-status] Error parsing request body:', err);
      throw new Error(`Invalid request body format: ${err.message}`);
    }
    
    const { jobId, exportTaskId } = body || {};
    
    if (!jobId) {
      console.error('[check-job-status] No job ID provided in request');
      throw new Error('Job ID is required');
    }

    if (!exportTaskId) {
      console.error('[check-job-status] No export task ID provided in request');
      throw new Error('Export task ID is required');
    }
    
    console.log('[check-job-status] Checking status of job:', {
      jobId,
      exportTaskId
    });

    // Create signature for job status check
    const endpoint = `/jobs/${jobId}`;
    const encoder = new TextEncoder();
    const secretKey = encoder.encode(CLOUDCONVERT_SIGNING_SECRET);
    const message = encoder.encode(endpoint);
    
    // Use Deno's crypto API for HMAC-SHA256
    const key = await crypto.subtle.importKey(
      "raw", secretKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    
    const signature = await crypto.subtle.sign("HMAC", key, message);
    
    // Convert signature to hex string
    const signatureHex = Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Check job status
    console.log(`[check-job-status] Sending request to ${CLOUDCONVERT_API_URL}${endpoint}`);
    const statusResponse = await fetch(`${CLOUDCONVERT_API_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${signatureHex}`
      }
    });
    
    if (!statusResponse.ok) {
      const errorText = await statusResponse.text();
      console.error(`[check-job-status] Job status check failed: Status ${statusResponse.status}`, errorText);
      throw new Error(`Failed to check job status: ${statusResponse.status} ${statusResponse.statusText}. ${errorText}`);
    }
    
    const statusData = await statusResponse.json();
    console.log('[check-job-status] Job status checked successfully:', statusData.data.status);
    
    // Find the export task
    const exportTask = Object.values(statusData.data.tasks).find(task => task.id === exportTaskId);
    if (!exportTask) {
      console.error('[check-job-status] Export task not found in job data');
      throw new Error('Export task not found in CloudConvert job data');
    }
    
    console.log('[check-job-status] Export task status:', exportTask.status);
    
    // Check if the job is finished and has a download URL
    if (exportTask.status === 'finished' && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
      const downloadUrl = exportTask.result.files[0].url;
      console.log('[check-job-status] File is ready for download at:', downloadUrl);
      
      return new Response(
        JSON.stringify({
          success: true,
          fileReady: true,
          downloadUrl: downloadUrl
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else if (exportTask.status === 'error') {
      // Handle task error
      console.error('[check-job-status] Export task failed:', exportTask.message || 'Unknown error');
      throw new Error(`Export task failed: ${exportTask.message || 'Unknown error'}`);
    } else {
      // Still processing
      console.log('[check-job-status] File not ready yet, current status:', exportTask.status);
      
      return new Response(
        JSON.stringify({
          success: true,
          fileReady: false,
          status: exportTask.status
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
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
