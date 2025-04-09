
import { getChatCompletion } from '../services/openaiService.ts';
import { getNotesForChat } from '../services/noteService.ts';
import { getMetaSummariesForChat } from '../services/metaSummaryService.ts';
import { adminClient } from '../utils/supabaseClient.ts';

// Get the system prompt for brainstorming
async function getBrainstormingSystemPrompt(): Promise<string> {
  try {
    console.log('Fetching brainstorming system prompt');
    const { data, error } = await adminClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'brainstorming')
      .single();

    if (error) {
      console.error('Error fetching system prompt:', error);
      return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
    }

    console.log('Successfully fetched brainstorming system prompt');
    return data.content;
  } catch (error) {
    console.error('Error in getBrainstormingSystemPrompt:', error);
    return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
  }
}

// Detect if the message is likely requesting web search
function detectSearchIntent(message: string): boolean {
  const searchPhrases = [
    'search for', 'search the web', 'search the internet', 'look up', 'find information',
    'search online', 'google', 'search google', 'find on the web', 'look online',
    'web search', 'internet search', 'find out', 'research', 'check online',
    'what is the latest', 'recent news', 'current information', 'updated info',
    'tell me about', 'what happened', 'can you find'
  ];
  
  const messageLower = message.toLowerCase();
  
  return searchPhrases.some(phrase => messageLower.includes(phrase.toLowerCase()));
}

// Handle chat completion requests
export async function handleChatCompletion({ 
  messages, 
  chatId, 
  noteIds = [],
  metaSummaryIds = [], 
  isFirstMessage = false,
  contextAlreadySent = false,
  enableWebSearch = false
}: {
  messages: any[],
  chatId?: string,
  noteIds?: string[],
  metaSummaryIds?: string[],
  isFirstMessage?: boolean,
  contextAlreadySent?: boolean,
  enableWebSearch?: boolean
}) {
  console.log(`Handling chat completion for chat ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);
  console.log(`Provided note IDs: ${noteIds.length}, meta-summary IDs: ${metaSummaryIds.length}`);
  console.log(`Web search enabled: ${enableWebSearch}`);

  try {
    // Process chat if chatId is provided
    let chatNotes = [];
    let chatMetaSummaries = [];
    
    // Check the latest user message for search intent if not explicitly enabled
    if (!enableWebSearch && messages.length > 0) {
      const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
      if (lastUserMessage && detectSearchIntent(lastUserMessage.content)) {
        console.log('Search intent detected in the message');
        enableWebSearch = true;
      }
    }
    
    if (chatId) {
      // Only attempt to fetch additional context for the first message or if context hasn't been sent
      if (!contextAlreadySent) {
        console.log("Adding context to this message");
        
        try {
          // Get notes attached to the chat
          chatNotes = await getNotesForChat(chatId);
          console.log(`Found ${chatNotes.length} notes attached to chat ${chatId}`);
          
          // Get meta-summaries attached to the chat
          chatMetaSummaries = await getMetaSummariesForChat(chatId);
          console.log(`Found ${chatMetaSummaries.length} meta-summaries attached to chat ${chatId}`);
          
          if (chatMetaSummaries.length > 0) {
            console.log("Meta summaries content preview:");
            chatMetaSummaries.forEach(ms => {
              console.log(`- ${ms.title}: ${ms.content.substring(0, 100)}...`);
            });
          }
        } catch (contextError) {
          console.error("Error retrieving context for chat:", contextError);
          // Continue without context if there's an error
        }
      }
      
      // Get the system prompt
      let systemPrompt = 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
      try {
        systemPrompt = await getBrainstormingSystemPrompt();
      } catch (promptError) {
        console.error("Error retrieving system prompt:", promptError);
        // Continue with default prompt if there's an error
      }
      
      // If web search is enabled, add to the system prompt
      if (enableWebSearch) {
        systemPrompt += '\n\nYou can search the web to find current information when the user asks for it.';
      }
      
      // Add the system prompt message
      messages = [
        { role: "system", content: systemPrompt },
        ...messages
      ];
      
      // Add contextual information from notes if available
      if (chatNotes.length > 0) {
        const notesContext = chatNotes.map(note => 
          `Note: "${note.title}"\n${note.summary || note.content || 'No content available'}`
        ).join('\n\n---\n\n');
        
        messages = [
          ...messages,
          {
            role: "system",
            content: `The following notes are relevant to this conversation:\n\n${notesContext}`
          }
        ];
      }
      
      // Add contextual information from meta-summaries if available
      if (chatMetaSummaries.length > 0) {
        const metaSummariesContext = chatMetaSummaries.map(ms => 
          `Meta-Summary: "${ms.title}"\n${ms.content}`
        ).join('\n\n---\n\n');
        
        // Add instructions on how to utilize meta-summaries
        const metaInstructions = `
You have been provided with meta-summaries that contain synthesized information from multiple notes. 
When the user asks about this content or when it's relevant to the conversation:
1. Refer to the specific meta-summary by title when appropriate
2. Suggest possible actions the user might take based on this information, such as:
   - Creating quiz questions to test knowledge
   - Outlining study plans
   - Identifying key concepts for further exploration
   - Developing projects based on the material
3. Offer to elaborate on any specific part of the meta-summary content
        `;
        
        messages = [
          ...messages,
          {
            role: "system",
            content: `${metaInstructions}\n\nThe following meta-summaries are relevant to this conversation:\n\n${metaSummariesContext}`
          }
        ];
        
        console.log("Added meta-summaries context to messages");
      }
    } else {
      // Basic system prompt for chats without a chatId
      let systemPrompt = "You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.";
      
      // If web search is enabled, add to the system prompt
      if (enableWebSearch) {
        systemPrompt += '\n\nYou can search the web to find current information when the user asks for it.';
      }
      
      messages = [
        { role: "system", content: systemPrompt },
        ...messages
      ];
    }

    // Get the chat completion from OpenAI with web search if enabled
    console.log(`Sending ${messages.length} messages to OpenAI for completion with webSearch=${enableWebSearch}`);
    const response = await getChatCompletion(messages, enableWebSearch);

    // Return the response
    return {
      response,
      messages: messages.filter(msg => msg.role !== 'system'), // Remove system messages from response
      webSearchUsed: enableWebSearch
    };
  } catch (error) {
    console.error("Error in handleChatCompletion:", error);
    console.error("Error details:", error.stack);
    throw error; // Rethrow to be handled at the edge function level
  }
}

// This is the function expected by index.ts
export async function handleChatRequest(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
  
  // Parse the request body
  try {
    const { messages, chatId, noteIds, metaSummaryIds, isFirstMessage, contextAlreadySent, enableWebSearch } = await req.json();
    
    console.log("Chat request received with params:", {
      messageCount: messages.length,
      chatId: chatId || 'not provided',
      noteIdsCount: noteIds?.length || 0,
      metaSummaryIdsCount: metaSummaryIds?.length || 0,
      isFirstMessage: isFirstMessage || false,
      contextAlreadySent: contextAlreadySent || false,
      enableWebSearch: enableWebSearch || false
    });
    
    // Process the chat completion
    const result = await handleChatCompletion({
      messages,
      chatId,
      noteIds,
      metaSummaryIds,
      isFirstMessage,
      contextAlreadySent,
      enableWebSearch
    });
    
    // Return the chat completion result
    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );
  } catch (error) {
    console.error("Error handling chat request:", error);
    
    return new Response(
      JSON.stringify({
        error: "Failed to process chat request",
        details: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
}
