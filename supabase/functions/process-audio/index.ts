
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { handleAudioProcessing, validateRequestSize, getCorsHeaders } from "./services/requestHandler.ts";

// Maximum execution time (increased for large files)
const FUNCTION_TIMEOUT = 85 * 1000; // 85 seconds, allowing some buffer for response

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
    
    let requestBody;
    try {
      requestBody = await req.json();
    } catch (parseError) {
      console.error("Error parsing request JSON:", parseError);
      return new Response(
        JSON.stringify({ 
          error: "Invalid JSON in request body",
          details: parseError.message
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Log memory before processing
    const memBefore = Deno.memoryUsage();
    console.log(`Memory before processing: RSS=${Math.round(memBefore.rss/1024/1024)}MB, Heap=${Math.round(memBefore.heapUsed/1024/1024)}/${Math.round(memBefore.heapTotal/1024/1024)}MB`);
    
    // Set up timeout for the function
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`Function execution timed out after ${FUNCTION_TIMEOUT/1000} seconds`)), FUNCTION_TIMEOUT);
    });
    
    // Race the processing against the timeout
    const result = await Promise.race([
      handleAudioProcessing(requestBody),
      timeoutPromise
    ]);
    
    // Log memory after processing
    const memAfter = Deno.memoryUsage();
    console.log(`Memory after processing: RSS=${Math.round(memAfter.rss/1024/1024)}MB, Heap=${Math.round(memAfter.heapUsed/1024/1024)}/${Math.round(memAfter.heapTotal/1024/1024)}MB`);
    
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error("Error in process-audio function:", error);
    
    // Determine appropriate status code based on error
    let statusCode = 500;
    let errorMessage = error.message || "An unknown error occurred";
    
    if (errorMessage.includes("too large")) {
      statusCode = 413; // Payload Too Large
    } else if (errorMessage.includes("timed out")) {
      statusCode = 408; // Request Timeout
    } else if (errorMessage.includes("Memory limit")) {
      statusCode = 507; // Insufficient Storage
      errorMessage = "Memory limit exceeded. Please try with a smaller file or contact support."
    } else if (errorMessage.includes("Missing audio data") || errorMessage.includes("Invalid")) {
      statusCode = 400; // Bad Request
    }
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        errorDetails: {
          name: error.name,
          message: error.message
        }
      }),
      { 
        status: statusCode,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
