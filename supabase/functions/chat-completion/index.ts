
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

    console.log("Chat-completion request received:", {
      messageCount: messages.length,
      chatId,
      noteIdsCount: noteIds.length,
      metaSummaryIdsCount: metaSummaryIds.length,
      isFirstMessage,
      contextAlreadySent,
      metaSummaryDiscussion: metaSummaryDiscussion ? "true" : "false",
      hasSystemPrompt: systemPrompt ? "true" : "false"
    });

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
    
    // Create a detailed error message
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    const errorStack = error instanceof Error ? error.stack : 'No stack trace available';
    
    // Return an error response with detailed information
    return new Response(JSON.stringify({
      error: errorMessage,
      stack: errorStack,
      message: 'Failed to process chat completion request'
    }), {
      status: 500,
      headers: { 
        ...corsHeaders,
        'Content-Type': 'application/json' 
      },
    });
  }
});
