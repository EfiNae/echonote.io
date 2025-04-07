
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleChatCompletion } from "./handlers/chatHandler.ts";
import { corsHeaders } from "./utils/corsHeaders.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const reqBody = await req.json();
    const { 
      messages = [], 
      chatId, 
      noteIds = [],
      metaSummaryIds = [], // Support for meta-summary IDs
      isFirstMessage = false,
      contextAlreadySent = false
    } = reqBody;

    console.log(`Processing chat completion request for chat: ${chatId || 'unknown'}`);
    console.log(`Messages count: ${messages.length}, Notes: ${noteIds.length}, Meta-summaries: ${metaSummaryIds.length}`);

    // Process the chat completion request
    const response = await handleChatCompletion({
      messages,
      chatId,
      noteIds,
      metaSummaryIds, // Pass meta-summary IDs to handler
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
      success: false
    }), {
      status: 500,
      headers: { 
        ...corsHeaders,
        'Content-Type': 'application/json' 
      },
    });
  }
});
