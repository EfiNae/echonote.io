
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "./utils/corsHeaders.ts";
import { handleChatRequest } from "./handlers/chatHandler.ts";

console.log("Chat completion edge function started");

serve(async (req) => {
  console.log("Chat completion request received");
  console.log(`Request method: ${req.method}`);
  console.log(`Request URL: ${req.url}`);
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log("Handling CORS preflight request");
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Processing chat request");
    // Log some basic info about the request
    try {
      const contentType = req.headers.get('content-type');
      console.log(`Content-Type: ${contentType}`);
      
      if (contentType && contentType.includes('application/json')) {
        // Clone the request before reading to avoid consuming the body
        const reqClone = req.clone();
        const body = await reqClone.json();
        console.log(`Request contains ${Object.keys(body).length} fields`);
        
        // Check for presence of search-related flags
        if (body.enableWebSearch !== undefined) {
          console.log(`Request enableWebSearch flag: ${body.enableWebSearch}`);
        }
        
        // Check if there's a message that might be a search query
        if (body.messages && Array.isArray(body.messages) && body.messages.length > 0) {
          const lastMsg = body.messages[body.messages.length - 1];
          if (lastMsg.role === 'user') {
            const msgPreview = lastMsg.content.substring(0, 50) + (lastMsg.content.length > 50 ? '...' : '');
            console.log(`Last user message preview: "${msgPreview}"`);
          }
        }
      }
    } catch (bodyParseError) {
      console.error("Error parsing request body (for logging only):", bodyParseError);
      // Continue processing since this was just for logging
    }
    
    // Process the actual request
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
    
    return new Response(
      JSON.stringify({
        error: "Failed to process chat completion request",
        details: error.message,
        stack: error.stack
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
});

// Add a listener for unhandled rejections to prevent crashes
addEventListener("unhandledrejection", (event) => {
  console.error("Unhandled Promise Rejection:", event.reason);
  console.error("Stack trace (if available):", event.reason.stack);
});

// Make sure we see any uncaught errors
addEventListener("error", (event) => {
  console.error("Uncaught Error:", event.message);
  console.error("Error details:", event.error);
});
