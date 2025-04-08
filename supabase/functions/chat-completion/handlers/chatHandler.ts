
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
  inputMessages: any,
  chatId?: string,
  contextAlreadySent = false
) {
  // Guard clause - if inputMessages is null or undefined, return a default message array
  if (!inputMessages) {
    console.warn('Input messages is null or undefined, using default message');
    return [{ 
      role: "system", 
      content: "You are a helpful assistant. The previous messages could not be processed."
    }];
  }

  // Ensure messages is an array to prevent "not iterable" errors
  let messages: any[] = [];
  
  // Validate and normalize the messages input
  if (Array.isArray(inputMessages)) {
    // Check if array is empty
    if (inputMessages.length === 0) {
      console.log('Received empty messages array, using default system message');
      return [{ 
        role: "system", 
        content: "You are a helpful assistant. Ready to help with your brainstorming."
      }];
    }
    messages = [...inputMessages];
    console.log(`Successfully validated input as an array with ${messages.length} messages`);
  } else if (inputMessages && typeof inputMessages === 'object') {
    // Try to convert a single message object to an array
    console.log('Input is not an array but is an object, converting to array');
    messages = [inputMessages];
  } else {
    // Invalid input, log and use empty array
    console.error('Invalid messages format in prepareMessagesWithContext:', 
      typeof inputMessages, inputMessages);
    
    // Return early with just a system message to avoid further errors
    return [{ 
      role: "system", 
      content: "You are a helpful assistant. There was an error processing the previous messages."
    }];
  }
  
  // Validate each message in the array has proper role and content
  messages = messages.map(msg => {
    // Ensure message is an object
    if (!msg || typeof msg !== 'object') {
      console.warn('Invalid message format, replacing with default message');
      return { role: 'user', content: 'Hello' };
    }
    
    // Ensure role is valid
    if (!['system', 'user', 'assistant'].includes(msg.role)) {
      console.warn(`Invalid role "${msg.role}", defaulting to "user"`);
      msg.role = 'user';
    }
    
    // Ensure content exists
    if (msg.content === undefined || msg.content === null) {
      console.warn('Message has no content, setting to empty string');
      msg.content = '';
    }
    
    return msg;
  });
  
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
  
  // Final validation check before returning
  if (!Array.isArray(finalMessages) || finalMessages.length === 0) {
    console.error("Final messages validation failed, using fallback message");
    return [{ 
      role: "system", 
      content: "You are a helpful assistant. There was an error processing the previous messages."
    }];
  }
  
  console.log(`Final message array contains ${finalMessages.length} messages`);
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
  
  // Create a fallback in case messages is null or undefined
  if (!messages) {
    console.error('Messages is undefined or null in handleChatCompletion');
    return {
      response: "I'm sorry, there was an error processing your message. Please try again with a simpler request.",
      messages: []
    };
  }
  
  // Ensure messages is an array
  if (!Array.isArray(messages)) {
    console.error('Invalid messages format in handleChatCompletion, got:', typeof messages);
    if (typeof messages === 'object') {
      console.log('Attempting to convert non-array messages object to array');
      messages = [messages];
    } else {
      console.error('Cannot handle non-array, non-object messages');
      return {
        response: "I'm sorry, there was an error processing your message format. Please try again.",
        messages: []
      };
    }
  }

  try {
    // Add basic message validation - ensure there's at least one message
    if (messages.length === 0) {
      console.warn('Received empty messages array in handleChatCompletion');
      // Return a friendly response instead of throwing an error
      return {
        response: "Hello! How can I help with your brainstorming today?",
        messages: []
      };
    }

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
    
    // Return a friendly error message rather than throwing
    return {
      response: "I apologize, but I encountered an issue processing your request. Please try again with a simpler message or try refreshing the page.",
      error: error.message,
      messages: messages.filter(msg => msg.role !== 'system')
    };
  }
}

// Stream chat completion
export async function streamChatCompletion(
  req: Request,
  body: any
) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  };
  
  // Destructure and validate the request body with default values
  const { 
    messages = [], 
    chatId, 
    noteIds = [],
    metaSummaryIds = [], 
    isFirstMessage = false,
    contextAlreadySent = false
  } = body || {};
  
  console.log(`Handling streaming chat completion for chat ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);
  
  // Validate messages more thoroughly
  if (!messages) {
    console.error('Messages is undefined or null in streamChatCompletion');
    return new Response(
      JSON.stringify({
        error: "Messages cannot be null or undefined",
        type: 'error',
        message: "I'm sorry, there was an error processing your message. Please try again."
      }),
      { 
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
  
  // Handle empty messages array gracefully
  if (Array.isArray(messages) && messages.length === 0) {
    console.log('Empty messages array received in streamChatCompletion');
    return new Response(
      JSON.stringify({
        type: 'chunk',
        content: "Hello! How can I help with your brainstorming today?"
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
  
  // Convert messages to array if it's not already (recovery attempt)
  let processedMessages = messages;
  if (!Array.isArray(messages)) {
    console.error('Invalid messages format in streamChatCompletion, got:', typeof messages);
    if (typeof messages === 'object') {
      console.log('Attempting to convert non-array messages object to array');
      processedMessages = [messages];
    } else {
      console.error('Cannot handle non-array, non-object messages');
      return new Response(
        JSON.stringify({
          error: "Invalid messages format: messages must be an array or object",
          type: 'error',
          message: "I'm sorry, there was an error with the message format. Please try again."
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }
  }
  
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
  
  // Start processing in the background with CPU usage monitoring
  (async () => {
    const startTime = Date.now();
    // Set a reasonable timeout to avoid CPU exceeded errors (9 seconds is safe)
    const timeoutMs = 9000; 
    
    try {
      // Prepare messages with all the relevant context
      console.log('Starting message preparation...');
      const finalMessages = await prepareMessagesWithContext(
        processedMessages,
        chatId,
        contextAlreadySent
      );
      
      console.log(`Streaming ${finalMessages.length} messages to OpenAI`);
      
      // Log the first few messages for debugging
      console.log("Message sample for streaming:");
      finalMessages.slice(0, 3).forEach((msg, i) => {
        console.log(`[${i}] role: ${msg.role}, content: ${msg.content?.substring(0, 50)}...`);
      });
      
      // Check if we still have enough time for the API call (avoid timing out during API call)
      if (Date.now() - startTime > timeoutMs * 0.7) {
        console.warn('Processing took too long, returning early to avoid CPU timeout');
        send(JSON.stringify({ 
          type: 'error', 
          message: 'Processing took too long. Please try a simpler request or refresh the page.'
        }));
        end();
        return;
      }
      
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
    // Validate request body
    const text = await req.text();
    if (!text || text.trim() === '') {
      console.error('Empty request body received');
      return new Response(
        JSON.stringify({
          error: "Empty request body"
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }
    
    let body;
    try {
      body = JSON.parse(text);
    } catch (jsonError) {
      console.error('Error parsing JSON request body:', jsonError);
      console.error('Raw request body:', text);
      return new Response(
        JSON.stringify({
          error: "Invalid JSON in request body",
          details: jsonError.message
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }
    
    // Extract parameters, providing defaults for missing fields
    const { 
      messages = [], 
      chatId = null, 
      noteIds = [], 
      metaSummaryIds = [], 
      isFirstMessage = false, 
      contextAlreadySent = false, 
      stream = false 
    } = body;
    
    console.log("Chat request received with params:", {
      messageCount: Array.isArray(messages) ? messages.length : 'not an array',
      chatId: chatId || 'not provided',
      noteIdsCount: noteIds?.length || 0,
      metaSummaryIdsCount: metaSummaryIds?.length || 0,
      isFirstMessage: isFirstMessage || false,
      contextAlreadySent: contextAlreadySent || false,
      stream: stream || false
    });
    
    // Check if streaming is requested
    if (stream) {
      return streamChatCompletion(req, body);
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
    console.error("Error stack:", error.stack);
    
    return new Response(
      JSON.stringify({
        error: "Failed to process chat request",
        details: error.message,
        message: "I'm sorry, I couldn't process your request right now. Please try again with a simpler message."
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
}
