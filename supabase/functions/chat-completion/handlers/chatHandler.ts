
// deno-lint-ignore-file no-explicit-any
import { getNotes } from '../services/noteService.ts';
import { getMetaSummaries } from '../services/metaSummaryService.ts';
import { getChatCompletion } from '../services/openaiService.ts';
import { createSystemMessage } from '../services/messageService.ts';

// Type for chat completion request
interface ChatCompletionRequest {
  messages: any[];
  chatId?: string;
  noteIds?: string[];
  metaSummaryIds?: string[];
  isFirstMessage: boolean;
  contextAlreadySent: boolean;
}

// Type for chat completion response
interface ChatCompletionResponse {
  response: string;
  success: boolean;
  contextSent?: boolean;
}

/**
 * Handles chat completion requests with enhanced context awareness
 */
export const handleChatCompletion = async ({
  messages,
  chatId,
  noteIds = [],
  metaSummaryIds = [],
  isFirstMessage,
  contextAlreadySent,
}: ChatCompletionRequest): Promise<ChatCompletionResponse> => {
  try {
    console.log(`Processing chat completion for chat: ${chatId || 'unknown'}`);
    console.log(`Message count: ${messages.length}, Note IDs: ${noteIds.length}, Meta-summary IDs: ${metaSummaryIds.length}`);
    console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);

    // Initialize the array of messages to send to OpenAI
    const openAIMessages = [...messages];

    // Boolean to track if we sent context in this request
    let sentContextInThisRequest = false;

    // Only add the extra context if this is the first message and context hasn't been sent before
    if (isFirstMessage && !contextAlreadySent) {
      console.log('This is the first message and context has not been sent before, adding context');
      
      // Create system message - always include this for first message
      const systemMessage = await createSystemMessage();
      openAIMessages.unshift(systemMessage);
      
      // Add note content if available and this is first message
      if (noteIds.length > 0) {
        console.log(`Adding ${noteIds.length} notes to context`);
        try {
          const notes = await getNotes(noteIds);
          if (notes.length > 0) {
            // Insert the notes just after the system message
            const notesContext = {
              role: 'system',
              content: `Additional context from relevant notes:\n\n${notes.map((note, i) => 
                `Note ${i+1}: ${note.title}\n${note.content}`
              ).join('\n\n')}`
            };
            openAIMessages.splice(1, 0, notesContext);
            sentContextInThisRequest = true;
          }
        } catch (error) {
          console.error(`Error fetching notes: ${error.message}`);
          // Continue without notes rather than failing completely
        }
      }
      
      // Add meta-summary content if available
      if (metaSummaryIds.length > 0) {
        console.log(`Adding ${metaSummaryIds.length} meta-summaries to context`);
        try {
          const metaSummaries = await getMetaSummaries(metaSummaryIds);
          if (metaSummaries.length > 0) {
            // Insert the meta-summaries after notes (or after system message if no notes)
            const metaSummaryContext = {
              role: 'system',
              content: `Additional insights from meta-summaries:\n\n${metaSummaries.map((ms, i) => 
                `Meta-Summary ${i+1}: ${ms.title}\n${ms.content}`
              ).join('\n\n')}`
            };
            // Position depends on whether notes were added
            const insertPosition = sentContextInThisRequest ? 2 : 1;
            openAIMessages.splice(insertPosition, 0, metaSummaryContext);
            sentContextInThisRequest = true;
          }
        } catch (error) {
          console.error(`Error fetching meta-summaries: ${error.message}`);
          // Continue without meta-summaries rather than failing completely
        }
      }
    } else {
      // Even if not first message, always ensure we have a system message
      const systemMessage = await createSystemMessage();
      
      // Check if the first message is already a system message
      const hasSystemMessage = openAIMessages.length > 0 && 
                              openAIMessages[0].role === 'system';
      
      if (!hasSystemMessage) {
        openAIMessages.unshift(systemMessage);
        console.log('Added system message to non-first message');
      }
    }

    console.log(`Sending ${openAIMessages.length} messages to OpenAI`);
    
    // Get the completion from OpenAI
    const response = await getChatCompletion(openAIMessages);
    
    return {
      response,
      success: true,
      contextSent: sentContextInThisRequest
    };
  } catch (error) {
    console.error(`Error in handleChatCompletion: ${error.message}`);
    throw new Error(`Failed to handle chat completion: ${error.message}`);
  }
};
