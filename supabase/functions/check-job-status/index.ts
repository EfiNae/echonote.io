
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Get CloudConvert signing secret from environment variables
const CLOUDCONVERT_SIGNING_SECRET = Deno.env.get('CLOUDCONVERT_SIGNING_SECRET');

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
    
    const { tag } = body || {};
    
    if (!tag) {
      console.error('[check-job-status] No tag provided in request');
      throw new Error('Tag is required to look up job status');
    }
    
    console.log('[check-job-status] Checking status of jobs with tag:', tag);

    // Create expiration timestamp (1 hour from now)
    const expiresTimestamp = Math.floor(Date.now() / 1000) + 3600;
    console.log('[check-job-status] Expiration timestamp:', expiresTimestamp);
    
    // Create message to sign - we need to query jobs by tag
    const endpoint = `/jobs?filter[tag]=${tag}`;
    const encoder = new TextEncoder();
    const messageText = `${endpoint}${expiresTimestamp}`;
    console.log('[check-job-status] Message to sign:', messageText);
    
    const message = encoder.encode(messageText);
    
    try {
      if (!CLOUDCONVERT_SIGNING_SECRET) {
        throw new Error('CLOUDCONVERT_SIGNING_SECRET is not set in environment variables');
      }
      
      // Use Deno's crypto API for HMAC-SHA256
      console.log('[check-job-status] Importing HMAC key with secret length:', CLOUDCONVERT_SIGNING_SECRET.length);
      const key = await crypto.subtle.importKey(
        "raw", 
        encoder.encode(CLOUDCONVERT_SIGNING_SECRET), 
        { name: "HMAC", hash: "SHA-256" }, 
        false, 
        ["sign"]
      );
      
      console.log('[check-job-status] Key imported successfully, signing message...');
      const signature = await crypto.subtle.sign("HMAC", key, message);
      
      // Convert signature to hex string
      const signatureHex = Array.from(new Uint8Array(signature))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      console.log('[check-job-status] Generated signature (first 10 chars):', signatureHex.substring(0, 10) + '...');
    
      // Create the signed URL for checking job status
      const signedUrl = `https://api.cloudconvert.com/v2${endpoint}&expires=${expiresTimestamp}&signature=${signatureHex}`;
      console.log(`[check-job-status] Created signed URL (length): ${signedUrl.length}`);
      // Log URL pattern for debugging without exposing full URL
      console.log('[check-job-status] Signed URL pattern:', 
        signedUrl.substring(0, 50) + '...' + 
        signedUrl.substring(signedUrl.length - 20)
      );
      
      // Check job status using the signed URL
      console.log('[check-job-status] Sending request to CloudConvert API...');
      const statusResponse = await fetch(signedUrl);
      
      console.log('[check-job-status] Response received from CloudConvert API:', {
        status: statusResponse.status,
        statusText: statusResponse.statusText,
        headers: statusResponse.headers ? Object.fromEntries([...statusResponse.headers.entries()]) : 'No headers'
      });
      
      if (!statusResponse.ok) {
        let errorText;
        try {
          errorText = await statusResponse.text();
          console.error('[check-job-status] Error response body:', errorText);
        } catch (e) {
          console.error('[check-job-status] Could not read error response body:', e);
          errorText = 'Could not read error response';
        }
        
        throw new Error(`Failed to check job status: ${statusResponse.status} ${statusResponse.statusText}. ${errorText}`);
      }
      
      const statusData = await statusResponse.json();
      console.log('[check-job-status] Job status response:', JSON.stringify(statusData).substring(0, 500) + '...');
      
      // Check if any jobs are found
      if (!statusData.data || statusData.data.length === 0) {
        console.log('[check-job-status] No jobs found with tag:', tag);
        return new Response(
          JSON.stringify({
            success: true,
            fileReady: false,
            status: "waiting",
            message: "No jobs found yet with the specified tag"
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      // Find the most recent job
      const job = statusData.data[0]; // Most recent job first in the response
      console.log('[check-job-status] Found job with ID:', job.id);
      
      // Find export task with download URL
      const exportTask = Object.values(job.tasks)
        .find(task => task.operation === 'export/url');
      
      if (!exportTask) {
        console.log('[check-job-status] Export task not found in job data, available tasks:', 
          Object.keys(job.tasks).join(', '));
          
        return new Response(
          JSON.stringify({
            success: true,
            fileReady: false,
            status: "processing",
            message: "Export task not yet available"
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      console.log('[check-job-status] Export task status:', exportTask.status);
      
      // Check if the job is finished and has a download URL
      if (exportTask.status === 'finished' && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
        const downloadUrl = exportTask.result.files[0].url;
        console.log('[check-job-status] File is ready for download at:', downloadUrl.substring(0, 30) + '...');
        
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
    } catch (signError) {
      console.error('[check-job-status] Error during signature creation or API call:', signError);
      throw new Error(`API request failed: ${signError.message}`);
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
