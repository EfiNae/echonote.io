
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "./utils/corsHeaders.ts";
import { handleChatRequest } from "./handlers/chatHandler.ts";

console.log("Chat completion edge function started");

serve(async (req) => {
  console.log("Chat completion request received");
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log("Handling CORS preflight request");
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Processing chat request");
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
