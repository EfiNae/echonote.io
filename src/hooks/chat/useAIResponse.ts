
import { aiChatService } from '@/services/aiChatService';
import { ChatMessage } from './types';

export const useAIResponse = () => {
  // Get AI response using the aiChatService
  const getAIResponse = async (
    message: string, 
    previousMessages: ChatMessage[]
  ): Promise<string> => {
    try {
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
      
      // Use the aiChatService to get a response
      const response = await aiChatService.getChatCompletion(allMessages, {});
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
