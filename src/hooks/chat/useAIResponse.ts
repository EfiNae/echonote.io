
import { aiChatService } from '@/services/aiChatService';
import { ChatMessage } from './types';

export const useAIResponse = () => {
  // Get AI response using the aiChatService
  const getAIResponse = async (
    message: string, 
    previousMessages: ChatMessage[]
  ): Promise<string> => {
    try {
      // Extract noteIds from system messages that contain note context
      const noteSystemMessages = previousMessages.filter(msg => 
        msg.role === 'system' && 
        msg.content && 
        msg.content.includes('New notes attached to the conversation:')
      );
      
      // Extract meta summary IDs from system messages
      const metaSummarySystemMessages = previousMessages.filter(msg => 
        msg.role === 'system' && 
        msg.content && 
        msg.content.includes('New meta-summaries attached to the conversation:')
      );
      
      // Check if this is the first message in the chat
      const isFirstMessage = previousMessages.filter(msg => 
        msg.role === 'user' || msg.role === 'assistant'
      ).length === 0;
      
      // Format previous messages for the AI
      const messageHistory = previousMessages
        .filter(msg => !msg.isHidden) // Filter out hidden messages
        .map(msg => ({
          role: msg.role as 'user' | 'assistant' | 'system',
          content: msg.content
        }));
      
      // Add the new user message to the history
      const allMessages = [
        ...messageHistory,
        { role: 'user' as const, content: message }
      ];
      
      // Use the aiChatService to get a response with context about attached notes
      const response = await aiChatService.getChatCompletion(allMessages, {
        contextAlreadySent: noteSystemMessages.length > 0 || metaSummarySystemMessages.length > 0,
        isFirstMessage,
        enableWebSearch: false
      });
      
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
