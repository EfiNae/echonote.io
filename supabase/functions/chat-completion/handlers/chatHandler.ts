
import { getChatCompletion } from '../services/openaiService.ts';
import { getNotesForChat } from '../services/noteService.ts';
import { getMetaSummariesForChat } from '../services/metaSummaryService.ts';
import { supabaseClient } from '../utils/supabaseClient.ts';

// Get the system prompt for brainstorming
async function getBrainstormingSystemPrompt(): Promise<string> {
  try {
    const { data, error } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'brainstorming')
      .single();

    if (error) {
      console.error('Error fetching system prompt:', error);
      return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
    }

    return data.content;
  } catch (error) {
    console.error('Error in getBrainstormingSystemPrompt:', error);
    return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
  }
}

// Handle chat completion requests
export async function handleChatCompletion({ 
  messages, 
  chatId, 
  noteIds = [],
  metaSummaryIds = [], 
  isFirstMessage = false,
  contextAlreadySent = false,
  metaSummaryDiscussion = false,
  systemPrompt = ''
}: {
  messages: any[],
  chatId?: string,
  noteIds?: string[],
  metaSummaryIds?: string[],
  isFirstMessage?: boolean,
  contextAlreadySent?: boolean,
  metaSummaryDiscussion?: boolean,
  systemPrompt?: string
}) {
  console.log(`Handling chat completion for chat ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}, metaSummaryDiscussion: ${metaSummaryDiscussion}`);
  console.log(`Provided note IDs: ${noteIds.length}, meta-summary IDs: ${metaSummaryIds.length}`);
  
  // Handle meta-summary discussion requests (specifically triggered when a meta-summary is attached)
  if (metaSummaryDiscussion) {
    console.log("Processing a meta-summary discussion request with custom system prompt");
    
    // Use the provided system prompt for meta-summary discussions
    const customMessages = [
      { role: "system", content: systemPrompt || 'You are an AI Brainstorming Assistant that helps users explore ideas from meta-summaries' },
      ...messages
    ];
    
    console.log(`Sending ${customMessages.length} messages to GPT-4 for meta-summary discussion`);
    const response = await getChatCompletion(customMessages);
    
    return {
      response,
      messages: messages
    };
  }

  // Process chat if chatId is provided
  if (chatId) {
    // Only attempt to fetch additional context for the first message or if context hasn't been sent
    if (isFirstMessage && !contextAlreadySent) {
      console.log("First message detected, adding context");
      
      try {
        // Get notes attached to the chat
        const chatNotes = await getNotesForChat(chatId);
        console.log(`Found ${chatNotes.length} notes attached to chat ${chatId}`);
        
        // Get meta-summaries attached to the chat
        const chatMetaSummaries = await getMetaSummariesForChat(chatId);
        console.log(`Found ${chatMetaSummaries.length} meta-summaries attached to chat ${chatId}`);
        
        if (chatNotes.length > 0 || chatMetaSummaries.length > 0) {
          // Get the system prompt
          const systemPrompt = await getBrainstormingSystemPrompt();
          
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
            
            messages = [
              ...messages,
              {
                role: "system",
                content: `The following meta-summaries are relevant to this conversation:\n\n${metaSummariesContext}`
              }
            ];
          }
        }
      } catch (error) {
        console.error("Error adding context to first message:", error);
        // Continue without context if there's an error
      }
    } else {
      // Basic system prompt for non-first messages
      messages = [
        { role: "system", content: "You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas." },
        ...messages
      ];
    }
  }

  // Get the chat completion from OpenAI
  console.log(`Sending ${messages.length} messages to GPT-4 for completion`);
  const response = await getChatCompletion(messages);

  // Return the response
  return {
    response,
    messages: messages.filter(msg => msg.role !== 'system') // Remove system messages from response
  };
}
