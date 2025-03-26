
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log("Check job status function called");
    const { jobId, downloadUrl } = await req.json();
    
    if (!jobId && !downloadUrl) {
      throw new Error('Either jobId or downloadUrl must be provided');
    }
    
    // If we have a direct download URL, we can just check if it's valid
    if (downloadUrl) {
      try {
        const response = await fetch(downloadUrl, { method: 'HEAD' });
        if (response.ok) {
          return new Response(
            JSON.stringify({
              success: true,
              status: 'completed',
              downloadUrl
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        } else {
          return new Response(
            JSON.stringify({
              success: false,
              status: 'failed',
              error: `Download URL is not valid: ${response.status} ${response.statusText}`
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } catch (error) {
        return new Response(
          JSON.stringify({
            success: false,
            status: 'failed',
            error: `Error checking download URL: ${error.message}`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }
    
    // If we have a job ID, need to check with CloudConvert API
    if (jobId) {
      return new Response(
        JSON.stringify({
          success: false,
          status: 'not_implemented',
          message: 'Direct job ID checking is not implemented yet'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
  } catch (error) {
    console.error("Error in check-job-status function:", error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
