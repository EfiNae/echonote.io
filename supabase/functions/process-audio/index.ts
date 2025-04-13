
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { handleAudioProcessing, validateRequestSize, getCorsHeaders } from "./services/requestHandler.ts";

const corsHeaders = getCorsHeaders();

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("Process audio function called");
    console.log(`Memory usage at start: ${(Deno.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`);
    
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
      
      // Add timestamp for tracking
      requestBody.serverTimestamp = new Date().toISOString();
      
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
      console.log(`Estimated file size: ${(requestBody.audioData.length * 0.75 / 1024 / 1024).toFixed(2)} MB`);
      
      // Process the audio data - handle all errors explicitly
      try {
        const result = await handleAudioProcessing(requestBody);
        
        console.log(`Memory usage after processing: ${(Deno.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`);
        console.log(`Processing completed for audio file of size: ${(requestBody.audioData.length * 0.75 / 1024 / 1024).toFixed(2)} MB`);
        
        return new Response(
          JSON.stringify(result),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } catch (processingError) {
        console.error("Audio processing error:", processingError);
        
        // Determine if this is a memory error, timeout, or other issue
        const errorMessage = processingError.message || "Unknown processing error";
        let statusCode = 422;
        let errorCode = 'processing_failed';
        
        if (errorMessage.includes('memory') || errorMessage.includes('heap')) {
          statusCode = 507; // Insufficient Storage
          errorCode = 'insufficient_memory';
        } else if (errorMessage.includes('deadline') || errorMessage.includes('timeout')) {
          statusCode = 504; // Gateway Timeout
          errorCode = 'processing_timeout';
        } else if (errorMessage.includes('too large')) {
          statusCode = 413; // Payload Too Large
          errorCode = 'payload_too_large';
        }
        
        return new Response(
          JSON.stringify({ 
            error: errorMessage,
            code: errorCode,
            details: {
              timestamp: new Date().toISOString(),
              memory: `${(Deno.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`,
              message: processingError.message,
              name: processingError.name
            }
          }),
          { 
            status: statusCode,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }
    } catch (requestError) {
      console.error("Error processing request:", requestError);
      return new Response(
        JSON.stringify({ 
          error: requestError.message || "Error processing request",
          errorDetails: {
            name: requestError.name,
            stack: requestError.stack,
            cause: requestError.cause ? String(requestError.cause) : undefined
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
      function: "process-audio",
      memory: `${(Deno.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`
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
