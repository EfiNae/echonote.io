
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { handleAudioProcessing, validateRequestSize, getCorsHeaders } from "./services/requestHandler.ts";

serve(async (req) => {
  const corsHeaders = getCorsHeaders();
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("Process audio function called");
    
    // Check content length early if available
    const contentLengthResponse = validateRequestSize(req.headers.get('content-length'));
    if (contentLengthResponse) {
      return contentLengthResponse;
    }
    
    const requestBody = await req.json();
    
    // Process the audio data
    const result = await handleAudioProcessing(requestBody);
    
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error("Error in process-audio function:", error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message || "An unknown error occurred",
        errorDetails: {
          stack: error.stack,
          name: error.name
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
