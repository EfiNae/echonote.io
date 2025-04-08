
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "./utils/corsHeaders.ts";
import { handleChatRequest } from "./handlers/chatHandler.ts";

console.log("Chat completion edge function started");

// Set a timeout for the entire function to avoid CPU exceeded errors
const MAX_EXECUTION_TIME = 9000; // 9 seconds (Supabase Edge Functions time out at 10 seconds)

serve(async (req) => {
  console.log("Chat completion request received");
  const requestStartTime = Date.now();
  
  // Create a timeout promise
  const timeoutPromise = new Promise<Response>((_, reject) => {
    setTimeout(() => {
      reject(new Error("Function execution timed out"));
    }, MAX_EXECUTION_TIME);
  });
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log("Handling CORS preflight request");
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Race the request handling against the timeout
    return await Promise.race([
      (async () => {
        console.log("Processing chat request");
        try {
          const response = await handleChatRequest(req);
          console.log("Chat request processed successfully");
          return response;
        } catch (error) {
          console.error("Error in chat-completion function:", error);
          
          // Enhanced error logging
          console.error("Error details:", {
            message: error.message,
            stack: error.stack,
            name: error.name
          });
          
          // Check if we're about to hit the CPU timeout
          if (Date.now() - requestStartTime > MAX_EXECUTION_TIME * 0.9) {
            console.error("Request took too long and was about to timeout");
            return new Response(
              JSON.stringify({
                error: "Request processing took too long",
                message: "The request took too long to process. Please try again with a simpler message."
              }),
              {
                status: 408, // Request Timeout
                headers: { ...corsHeaders, "Content-Type": "application/json" }
              }
            );
          }
          
          // Return a more user-friendly error message
          return new Response(
            JSON.stringify({
              error: "Failed to process chat completion request",
              details: error.message,
              message: "We encountered an issue processing your message. Please try again with a simpler request."
            }),
            {
              status: 500,
              headers: { ...corsHeaders, "Content-Type": "application/json" }
            }
          );
        }
      })(),
      timeoutPromise
    ]);
    
  } catch (error) {
    console.error("Error in chat-completion function:", error);
    
    // Check if it's a timeout error
    if (error.message === "Function execution timed out") {
      console.error("Function timed out after", Date.now() - requestStartTime, "ms");
      return new Response(
        JSON.stringify({
          error: "Request timed out",
          message: "The request took too long to process. Please try again with a simpler message or refresh the page."
        }),
        {
          status: 408,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }
    
    // Enhanced error logging for other errors
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    
    // Return a more user-friendly error message
    return new Response(
      JSON.stringify({
        error: "Failed to process chat completion request",
        details: error.message,
        message: "We encountered an issue processing your message. Please try again with a simpler request."
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
});

// Add listeners for unhandled exceptions to prevent crashes
addEventListener("unhandledrejection", (event) => {
  console.error("Unhandled Promise Rejection:", event.reason);
});

addEventListener("error", (event) => {
  console.error("Unhandled Error:", event.error);
});
