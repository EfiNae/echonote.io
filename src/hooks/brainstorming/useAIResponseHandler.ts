
import { supabase } from '@/integrations/supabase/client';
import { aiChatService } from '@/services/aiChatService';
import { toast } from '@/hooks/use-toast';

export function useAIResponseHandler() {
  // Helper function to call the OpenAI API and get a response for the first message
  const getInitialAIResponse = async (message: string): Promise<string> => {
    try {
      return await aiChatService.getInitialResponse(message);
    } catch (error) {
      console.error('Error getting initial AI response:', error);
      return "I'm sorry, I couldn't process your request at the moment. Please try again.";
    }
  };

  const saveInitialMessages = async (chatId: string, initialMessage: string) => {
    try {
      console.log(`Saving initial message for chat ${chatId}`);
      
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
      toast({
        title: 'Error',
        description: 'Your message was delivered but there was an issue getting a response.',
        variant: 'destructive',
      });
      throw error;
    }
  };

  return {
    getInitialAIResponse,
    saveInitialMessages
  };
}
