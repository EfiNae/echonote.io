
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
      metaSummaryIds = [], 
      isFirstMessage = false,
      contextAlreadySent = false,
      metaSummaryDiscussion = false,
      systemPrompt = ''
    } = reqBody;

    // Process the chat completion request
    const response = await handleChatCompletion({
      messages,
      chatId,
      noteIds,
      metaSummaryIds,
      isFirstMessage,
      contextAlreadySent,
      metaSummaryDiscussion,
      systemPrompt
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
    
    // Return an error response
    return new Response(JSON.stringify({
      error: error.message || 'An unknown error occurred',
    }), {
      status: 500,
      headers: { 
        ...corsHeaders,
        'Content-Type': 'application/json' 
      },
    });
  }
});
