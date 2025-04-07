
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
      return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas. When presented with meta-summaries or notes, immediately analyze them and offer 3-4 creative directions or insights based on the content.';
    }

    return data.content;
  } catch (error) {
    console.error('Error in getBrainstormingSystemPrompt:', error);
    return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas. When presented with meta-summaries or notes, immediately analyze them and offer 3-4 creative directions or insights based on the content.';
  }
}

// Handle chat completion requests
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
                  content: `The following meta-summaries are relevant to this conversation. Analyze them and offer creative directions or insights based on this content:\n\n${metaSummariesContext}`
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
          { role: "system", content: "You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas. When presented with meta-summaries or notes, immediately analyze them and offer 3-4 creative directions or insights based on the content." },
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
  } catch (error) {
    console.error("Error in handleChatCompletion:", error);
    throw error; // Re-throw for proper handling in index.ts
  }
}
