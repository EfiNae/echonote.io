// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Since we're using the direct signed URL approach, this function is no longer needed
// but we'll keep it as a placeholder that returns a message indicating the change in approach
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[check-job-status] Function invoked at:', new Date().toISOString());
    console.log('[check-job-status] NOTE: This function is deprecated as we now use the direct signed URL approach');
    
    return new Response(
      JSON.stringify({
        success: false,
        message: "This endpoint is no longer in use. The application now uses the direct signed URL approach which does not require job status polling."
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[check-job-status] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `This endpoint is deprecated: ${error.message || 'Unknown error'}`,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
