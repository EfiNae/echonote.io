
import { supabase } from '@/integrations/supabase/client';
import { aiChatService } from '@/services/aiChatService';

export function useAIResponseHandler() {
  // Helper function to call the OpenAI API and get a response for the first message
  const getInitialAIResponse = async (message: string): Promise<string> => {
    return aiChatService.getInitialResponse(message);
  };

  const saveInitialMessages = async (chatId: string, initialMessage: string) => {
    try {
      // Store the initial message in brainstorming_chat_messages
      await supabase
        .from('brainstorming_chat_messages')
        .insert({
          chat_id: chatId,
          role: 'user',
          content: initialMessage.trim()
        });
      
      // Get AI response for the initial message
      const aiResponse = await getInitialAIResponse(initialMessage);
      
      // Store the AI response in the database
      await supabase
        .from('brainstorming_chat_messages')
        .insert({
          chat_id: chatId,
          role: 'assistant',
          content: aiResponse
        });
        
      return aiResponse;
    } catch (error) {
      console.error('Error saving initial messages:', error);
      throw error;
    }
  };

  return {
    getInitialAIResponse,
    saveInitialMessages
  };
}
