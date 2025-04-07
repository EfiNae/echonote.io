
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleChatCompletion } from "./handlers/chatHandler.ts";
import { corsHeaders } from "./utils/corsHeaders.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Parse request body
    let reqBody;
    try {
      reqBody = await req.json();
    } catch (parseError) {
      console.error("Error parsing request JSON:", parseError);
      return new Response(JSON.stringify({
        error: "Invalid JSON in request body",
        success: false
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

    // Validate required parameters
    if (!Array.isArray(messages) || messages.length === 0) {
      console.error("Missing or invalid 'messages' parameter");
      return new Response(JSON.stringify({
        error: "Missing or invalid 'messages' parameter",
        success: false
      }), {
        status: 400,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        },
      });
    }

    console.log(`Processing chat completion request for chat: ${chatId || 'unknown'}`);
    console.log(`Messages count: ${messages.length}, Notes: ${noteIds.length}, Meta-summaries: ${metaSummaryIds.length}`);
    console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);

    // Process the chat completion request
    const response = await handleChatCompletion({
      messages,
      chatId,
      noteIds,
      metaSummaryIds,
      isFirstMessage,
      contextAlreadySent
    });

    // Return the successful response
    return new Response(JSON.stringify(response), {
      headers: { 
        ...corsHeaders,
        'Content-Type': 'application/json' 
      },
    });
  } catch (error) {
    console.error("Error in chat-completion edge function:", error);
    
    // Return a more detailed error response
    return new Response(JSON.stringify({
      error: error.message || 'An unknown error occurred',
      success: false,
      details: {
        name: error.name,
        stack: error.stack?.split("\n").slice(0, 3).join("\n") // First 3 lines of stack trace
      }
    }), {
      status: 500,
      headers: { 
        ...corsHeaders,
        'Content-Type': 'application/json' 
      },
    });
  }
});
