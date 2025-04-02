
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';
import { formatNotesContext, getAttachedNoteIds } from '../services/noteService.ts';
import { summarizeConversation } from '../services/messageService.ts';
import { getChatCompletion } from '../services/openaiService.ts';

export const handleChatCompletion = async (req: Request): Promise<Response> => {
  const requestBody = await req.json();

  console.log('Request received:', {
    chatId: requestBody.chatId || 'none',
    isFirstMessage: requestBody.isFirstMessage || false,
    contextAlreadySent: requestBody.contextAlreadySent || false,
    messageCount: requestBody.messages?.length || 0,
    hasNoteIds: (requestBody.noteIds?.length > 0) || false,
  });

  // Extract data from the request body
  const { 
    messages, 
    isFirstMessage = false, 
    contextAlreadySent = false 
  } = requestBody;

  if (!messages) {
    return new Response(JSON.stringify({ error: 'Missing messages in the request body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Get noteIds from request body
  const noteIds = requestBody.noteIds || [];
  
  // Fetch the chat to get additional note IDs if available
  let uniqueNoteIds = [...noteIds];
  
  if (requestBody.chatId) {
    console.log(`Processing request for chat ${requestBody.chatId}`);
    
    // Get note IDs from either the new table or legacy field
    const attachedNoteIds = await getAttachedNoteIds(requestBody.chatId);
    
    // Add any new note IDs to our collection
    if (attachedNoteIds.length > 0) {
      uniqueNoteIds = [...new Set([...uniqueNoteIds, ...attachedNoteIds])];
    }
  }
  
  // Format and fetch notes content - use different formats based on whether this is the first message
  // and if context has already been sent
  let noteContext = '';
  if (uniqueNoteIds.length > 0) {
    // Only send full context if it's the first message AND context hasn't been sent yet
    const shouldSendFullContext = isFirstMessage && !contextAlreadySent;
    
    console.log(`Note context decision - uniqueNoteIds: ${uniqueNoteIds.length}, isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}, shouldSendFullContext: ${shouldSendFullContext}`);
    
    if (shouldSendFullContext) {
      console.log(`Fetching FULL notes context for ${uniqueNoteIds.length} notes`);
      noteContext = await formatNotesContext(uniqueNoteIds, true);
    } else if (uniqueNoteIds.length > 0) {
      console.log(`Fetching MINIMAL notes context for ${uniqueNoteIds.length} notes`);
      noteContext = await formatNotesContext(uniqueNoteIds, false);
    }
  } else {
    console.log('No notes attached to this chat, skipping context fetch');
  }

  // Include the system prompt
  const systemPrompt = {
    role: 'system',
    content: `You are an assistant helping brainstorm ideas. Focus on answering the user's questions and providing helpful and creative insights. Be concise and to the point.`,
  };

  // Add note context to the system prompt if available
  if (noteContext) {
    console.log(`Adding note context to system prompt (length: ${noteContext.length} chars)`);
    systemPrompt.content += `\n${noteContext}`;
  } else {
    console.log('No note context to add to system prompt');
  }

  // Apply conversation summarization to reduce token count
  let processedMessages = summarizeConversation([...messages]);
  
  // Add the system prompt to the beginning of the messages array
  processedMessages.unshift(systemPrompt);

  try {
    // Call OpenAI API to get completion
    const output = await getChatCompletion(processedMessages);

    // Return the completion text
    return new Response(
      JSON.stringify({ response: output }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
};
