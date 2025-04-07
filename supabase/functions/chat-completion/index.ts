
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleChatCompletion } from "./handlers/chatHandler.ts";
import { corsHeaders } from "./utils/corsHeaders.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Chat-completion edge function called");
    
    // Parse the request body
    let reqBody;
    try {
      reqBody = await req.json();
      console.log("Request body parsed successfully");
    } catch (parseError) {
      console.error("Error parsing request body:", parseError);
      return new Response(JSON.stringify({
        error: "Invalid JSON in request body",
        details: parseError.message
      }), {
        status: 400,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        },
      });
    }
    
    // Extract parameters
    const { 
      messages = [], 
      chatId, 
      noteIds = [],
      metaSummaryIds = [],
      isFirstMessage = false,
      contextAlreadySent = false
    } = reqBody;
    
    // Log important request details
    console.log(`Processing chat request with ${messages.length} messages`);
    console.log(`Chat ID: ${chatId || 'none'}`);
    console.log(`Note IDs count: ${noteIds.length}`);
    console.log(`Meta summary IDs count: ${metaSummaryIds.length}`);
    console.log(`Is first message: ${isFirstMessage}`);
    console.log(`Context already sent: ${contextAlreadySent}`);
    
    // Validate messages
    if (!Array.isArray(messages)) {
      console.error("Invalid messages format: not an array");
      return new Response(JSON.stringify({
        error: "Messages must be an array"
      }), {
        status: 400,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        },
      });
    }
    
    if (messages.length === 0) {
      console.error("No messages provided in request");
      return new Response(JSON.stringify({
        error: "No messages provided"
      }), {
        status: 400,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        },
      });
    }

    // Process the chat completion request
    try {
      const response = await handleChatCompletion({
        messages,
        chatId,
        noteIds,
        metaSummaryIds,
        isFirstMessage,
        contextAlreadySent
      });
      
      console.log("Chat completion successful");
      
      // Return the successful response
      return new Response(JSON.stringify(response), {
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        },
      });
    } catch (processingError) {
      console.error("Error processing chat completion:", processingError);
      console.error("Stack trace:", processingError.stack);
      
      return new Response(JSON.stringify({
        error: "Error processing chat completion",
        message: processingError.message,
        stack: processingError.stack
      }), {
        status: 500,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        },
      });
    }
  } catch (error) {
    console.error("Unhandled error in chat-completion edge function:", error);
    console.error("Stack trace:", error.stack);
    
    // Return an error response
    return new Response(JSON.stringify({
      error: "An unknown error occurred",
      message: error.message || 'Unknown error',
      stack: error.stack
    }), {
      status: 500,
      headers: { 
        ...corsHeaders,
        'Content-Type': 'application/json' 
      },
    });
  }
});
