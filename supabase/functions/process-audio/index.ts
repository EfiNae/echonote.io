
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
    
    try {
      // Get request body and log size for debugging
      const requestText = await req.text();
      console.log(`Request text size: ${requestText.length} bytes`);
      
      let requestBody;
      try {
        requestBody = JSON.parse(requestText);
        console.log("Successfully parsed request body as JSON");
      } catch (jsonParseError) {
        console.error("Error parsing request JSON:", jsonParseError);
        return new Response(
          JSON.stringify({ 
            error: "Failed to parse request body as JSON", 
            details: jsonParseError.message,
            textPreview: requestText.substring(0, 100) + "..."
          }),
          { 
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }
      
      // Check if audioData exists and validate its format before processing
      if (!requestBody.audioData) {
        console.error("Error: Missing audio data in request");
        return new Response(
          JSON.stringify({ 
            error: "Missing audio data in request body",
            receivedFields: Object.keys(requestBody)
          }),
          { 
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }
      
      console.log(`Audio data length: ${requestBody.audioData.length} chars`);
      console.log(`File type from request: ${requestBody.fileType || "not specified"}`);
      
      // Process the audio data
      const result = await handleAudioProcessing(requestBody);
      
      return new Response(
        JSON.stringify(result),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (processingError) {
      console.error("Error processing request:", processingError);
      return new Response(
        JSON.stringify({ 
          error: processingError.message || "Error processing request",
          errorDetails: {
            name: processingError.name,
            stack: processingError.stack,
            cause: processingError.cause ? String(processingError.cause) : undefined
          },
          timestamp: new Date().toISOString()
        }),
        { 
          status: 422,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
  } catch (error) {
    console.error("Unhandled error in process-audio function:", error);
    
    // Enhanced error reporting with more context
    const errorResponse = {
      error: error.message || "An unknown error occurred",
      errorDetails: {
        stack: error.stack,
        name: error.name,
        cause: error.cause ? String(error.cause) : undefined
      },
      timestamp: new Date().toISOString(),
      function: "process-audio"
    };
    
    // Log the full error details for debugging
    console.error("Detailed error information:", JSON.stringify(errorResponse, null, 2));
    
    return new Response(
      JSON.stringify(errorResponse),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
