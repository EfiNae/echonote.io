
import { getChatCompletion, streamChatCompletion } from '../services/openaiService.ts';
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

// Prepare messages with context for chat completion
async function prepareMessagesWithContext(
  messages: any[],
  chatId?: string,
  contextAlreadySent = false
) {
  let chatNotes = [];
  let chatMetaSummaries = [];
  let finalMessages = [...messages];
  
  // Process chat if chatId is provided
  if (chatId) {
    // Only attempt to fetch additional context if context hasn't been sent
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
    
    // Add the system prompt message
    finalMessages = [
      { role: "system", content: systemPrompt },
      ...finalMessages
    ];
    
    // Add contextual information from notes if available
    if (chatNotes.length > 0) {
      const notesContext = chatNotes.map(note => 
        `Note: "${note.title}"\n${note.summary || note.content || 'No content available'}`
      ).join('\n\n---\n\n');
      
      finalMessages = [
        ...finalMessages,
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
      
      finalMessages = [
        ...finalMessages,
        {
          role: "system",
          content: `${metaInstructions}\n\nThe following meta-summaries are relevant to this conversation:\n\n${metaSummariesContext}`
        }
      ];
      
      console.log("Added meta-summaries context to messages");
    }
  } else {
    // Basic system prompt for chats without a chatId
    finalMessages = [
      { role: "system", content: "You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas." },
      ...finalMessages
    ];
  }
  
  return finalMessages;
}

// Handle chat completion requests (non-streaming)
export async function handleChatCompletion({ 
  messages, 
  chatId, 
  noteIds = [],
  metaSummaryIds = [], 
  isFirstMessage = false,
  contextAlreadySent = false
}: {
  messages: any[],
  chatId?: string,
  noteIds?: string[],
  metaSummaryIds?: string[],
  isFirstMessage?: boolean,
  contextAlreadySent?: boolean
}) {
  console.log(`Handling chat completion for chat ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);
  console.log(`Provided note IDs: ${noteIds.length}, meta-summary IDs: ${metaSummaryIds.length}`);

  try {
    // Prepare messages with all the relevant context
    const finalMessages = await prepareMessagesWithContext(
      messages,
      chatId,
      contextAlreadySent
    );

    // Get the chat completion from OpenAI
    console.log(`Sending ${finalMessages.length} messages to OpenAI for completion`);
    const response = await getChatCompletion(finalMessages);

    // Return the response
    return {
      response,
      messages: messages.filter(msg => msg.role !== 'system') // Remove system messages from response
    };
  } catch (error) {
    console.error("Error in handleChatCompletion:", error);
    console.error("Error details:", error.stack);
    throw error; // Rethrow to be handled at the edge function level
  }
}

// Stream chat completion (new function)
export async function streamChatCompletion(
  req: Request,
  { 
    messages, 
    chatId, 
    noteIds = [],
    metaSummaryIds = [], 
    isFirstMessage = false,
    contextAlreadySent = false
  }: {
    messages: any[],
    chatId?: string,
    noteIds?: string[],
    metaSummaryIds?: string[],
    isFirstMessage?: boolean,
    contextAlreadySent?: boolean
  }
) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  };
  
  console.log(`Handling streaming chat completion for chat ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);
  
  let controller: ReadableStreamController<Uint8Array> | null = null;
  const encoder = new TextEncoder();
  
  const stream = new ReadableStream({
    start(ctrl) {
      controller = ctrl;
    },
    cancel(reason) {
      console.log("Stream was canceled:", reason);
    }
  });
  
  // Function to send a message through the stream
  const send = (data: string) => {
    if (controller) {
      controller.enqueue(encoder.encode(`data: ${data}\n\n`));
    }
  };
  
  // Function to end the stream
  const end = () => {
    if (controller) {
      controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
      controller.close();
    }
  };
  
  // Start processing in the background
  (async () => {
    try {
      // Prepare messages with all the relevant context
      const finalMessages = await prepareMessagesWithContext(
        messages,
        chatId,
        contextAlreadySent
      );
      
      console.log(`Streaming ${finalMessages.length} messages to OpenAI`);
      
      // Use the streaming function from OpenAI service
      await streamChatCompletion(
        finalMessages,
        // On each chunk
        (chunk) => {
          send(JSON.stringify({ type: 'chunk', content: chunk }));
        },
        // On error
        (error) => {
          console.error("Streaming error:", error);
          send(JSON.stringify({ 
            type: 'error', 
            message: error.message || 'An error occurred during streaming'
          }));
          end();
        },
        // On complete
        () => {
          send(JSON.stringify({ type: 'complete' }));
          end();
        }
      );
      
    } catch (error) {
      console.error("Error in streamChatCompletion:", error);
      send(JSON.stringify({ 
        type: 'error', 
        message: error.message || 'An error occurred processing your request'
      }));
      end();
    }
  })();
  
  return new Response(stream, { headers: corsHeaders });
}

// This is the function expected by index.ts
export async function handleChatRequest(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
  
  // Parse the request body
  try {
    const { messages, chatId, noteIds, metaSummaryIds, isFirstMessage, contextAlreadySent, stream } = await req.json();
    
    console.log("Chat request received with params:", {
      messageCount: messages.length,
      chatId: chatId || 'not provided',
      noteIdsCount: noteIds?.length || 0,
      metaSummaryIdsCount: metaSummaryIds?.length || 0,
      isFirstMessage: isFirstMessage || false,
      contextAlreadySent: contextAlreadySent || false,
      stream: stream || false
    });
    
    // Check if streaming is requested
    if (stream) {
      return streamChatCompletion(req, {
        messages,
        chatId,
        noteIds,
        metaSummaryIds,
        isFirstMessage,
        contextAlreadySent
      });
    }
    
    // Process the chat completion (non-streaming)
    const result = await handleChatCompletion({
      messages,
      chatId,
      noteIds,
      metaSummaryIds,
      isFirstMessage,
      contextAlreadySent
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
