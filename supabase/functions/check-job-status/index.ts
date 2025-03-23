
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { delay } from "https://deno.land/std@0.208.0/async/delay.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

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
    
    const { downloadUrl } = body || {};
    
    if (!downloadUrl) {
      console.error('[check-job-status] No download URL provided in request');
      throw new Error('No download URL provided');
    }

    console.log('[check-job-status] Checking download URL:', downloadUrl);
    
    // Call the download URL to see if the file is ready
    let downloadResponse;
    try {
      downloadResponse = await fetch(downloadUrl, {
        method: 'HEAD',
      });
      
      console.log('[check-job-status] Download URL check response:', {
        status: downloadResponse.status,
        statusText: downloadResponse.statusText,
        headers: Object.fromEntries([...downloadResponse.headers.entries()]),
      });
    } catch (fetchError) {
      console.error('[check-job-status] Error fetching download URL:', fetchError);
      throw new Error(`Download URL check failed: ${fetchError.message}`);
    }
    
    if (downloadResponse.ok) {
      console.log('[check-job-status] File is ready for download');
      return new Response(
        JSON.stringify({
          success: true,
          downloadUrl: downloadUrl,
          fileReady: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      console.log('[check-job-status] File is not ready yet, status:', downloadResponse.status);
      return new Response(
        JSON.stringify({
          success: true,
          downloadUrl: downloadUrl,
          fileReady: false,
          status: downloadResponse.status,
          statusText: downloadResponse.statusText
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
