import { aiChatService } from '@/services/aiChatService';
import { ChatMessage } from './types';
import { PersonaType, DEFAULT_PERSONA } from '@/types/personas';

export const useAIResponse = () => {
  // Enhanced AI response function with better context handling
  const getAIResponse = async (
    message: string,
    previousMessages: ChatMessage[],
    persona: PersonaType = DEFAULT_PERSONA,
    chatId?: string,
    noteIds?: string[],
    metaSummaryIds?: string[],
    enableWebSearch: boolean = false
  ): Promise<string> => {
    try {
      console.log("Getting AI response with message:", message.slice(0, 50) + "...");
      console.log(`Previous messages count: ${previousMessages.length}`);
      console.log(`Using persona: ${persona}`);
      console.log(`Chat ID: ${chatId}`);
      console.log(`Note IDs: ${noteIds?.length || 0} notes`, noteIds);
      console.log(`Meta-summary IDs: ${metaSummaryIds?.length || 0} meta-summaries`, metaSummaryIds);

      // Extract system messages that contain note context
      const noteSystemMessages = previousMessages.filter(msg =>
        msg.role === 'system' &&
        msg.content &&
        (msg.content.includes('New notes attached to the conversation:') ||
         msg.content.includes('Note "'))
      );

      // Extract meta summary system messages
      const metaSummarySystemMessages = previousMessages.filter(msg =>
        msg.role === 'system' &&
        msg.content &&
        (msg.content.includes('New meta-summaries attached to the conversation:') ||
         msg.content.includes('Meta-summary "'))
      );

      // Check if this is the first message in the chat
      const isFirstMessage = previousMessages.filter(msg =>
        msg.role === 'user' || msg.role === 'assistant'
      ).length === 0;

      // Check for note content messages - these are crucial for context
      const noteContentMessages = previousMessages.filter(msg =>
        msg.role === 'system' &&
        msg.content &&
        msg.content.includes('Note "')
      );

      console.log(`Found ${noteContentMessages.length} note content messages`);
      console.log(`Found ${metaSummarySystemMessages.length} meta-summary messages`);

      // Format previous messages for the AI, ensuring we include all note content
      // IMPORTANT: We must include note content messages even if they're marked "hidden"
      const messageHistory = previousMessages
        .map(msg => {
          // For system messages with note content, make sure they're not filtered out
          const isNoteContentMsg = msg.role === 'system' &&
                                   msg.content &&
                                   (msg.content.includes('Note "') ||
                                    msg.content.includes('Meta-summary "'));

          // If it's a note content message, force include regardless of hidden status
          const shouldInclude = !msg.isHidden || isNoteContentMsg;

          if (shouldInclude) {
            return {
              role: msg.role as 'user' | 'assistant' | 'system',
              content: msg.content
            };
          }
          return null;
        })
        .filter(Boolean); // Remove nulls

      // Add the new user message to the history
      const allMessages = [
        ...messageHistory,
        { role: 'user' as const, content: message }
      ];

      console.log(`Sending ${allMessages.length} messages to AI service`);

      // Log a preview of note content messages to verify they're included
      const noteContentPreview = noteContentMessages.map(msg =>
        msg.content.substring(0, 40) + '...'
      );
      console.log("Note content preview:", noteContentPreview);

      // Use the aiChatService to get a response with context about attached notes
      const response = await aiChatService.getChatCompletion(allMessages, {
        chatId, // Pass chatId so edge function can fetch notes
        noteIds, // Pass note IDs so edge function knows what notes are attached
        metaSummaryIds, // Pass meta-summary IDs so edge function knows what meta-summaries are attached
        contextAlreadySent: false, // We're explicitly including all context each time
        isFirstMessage,
        enableWebSearch, // User-controlled via web search toggle (chat or profile preference)
        persona // Pass the selected persona for two-layer prompting
      });

      console.log("Received AI response with length:", response.response.length);

      return response.response;
    } catch (error) {
      console.error('Error getting AI response:', error);
      return "I'm sorry, I couldn't process your request at the moment. Please try again.";
    }
  };

  return {
    getAIResponse
  };
};
