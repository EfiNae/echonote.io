
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { fetchChatNotes } from '@/services/brainstormingService';
import { ChatMessage } from './types';

export const useAIResponse = (chatId?: string) => {
  // Get AI response from our edge function
  const getAIResponse = async (
    userMessage: string, 
    messages: ChatMessage[],
    isFirstMessage: boolean
  ): Promise<string> => {
    try {
      // Collect all previous messages to provide context (excluding hidden system messages)
      const contextMessages = messages
        .filter(msg => !msg.isHidden)
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }));
      
      // Add the new user message
      contextMessages.push({ role: 'user', content: userMessage });
      
      console.log("Calling AI with context messages count:", contextMessages.length);
      
      // Get note IDs for the current chat if we have a chatId
      let noteIds: string[] = [];
      if (chatId) {
        try {
          const notes = await fetchChatNotes(chatId);
          noteIds = notes.map(note => note.id);
          console.log(`Found ${noteIds.length} attached notes for chat ${chatId}`);
        } catch (error) {
          console.error('Error fetching notes for chat:', error);
        }
      }
      
      // Call our edge function with chatId and noteIds
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { 
          messages: contextMessages,
          chatId: chatId,
          noteIds: noteIds,
          isFirstMessage: isFirstMessage
        }
      });
      
      if (error) {
        console.error('Error calling AI assistant:', error);
        toast({
          title: 'Error',
          description: 'Failed to get AI response. Please try again.',
          variant: 'destructive',
        });
        return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
      }
      
      if (!data || !data.response) {
        console.error('Invalid response format from AI assistant:', data);
        toast({
          title: 'Error',
          description: 'Received invalid response format. Please try again.',
          variant: 'destructive',
        });
        return "I'm sorry, I received an invalid response format. Let's continue our discussion.";
      }
      
      return data.response;
    } catch (error) {
      console.error('Error getting AI response:', error);
      toast({
        title: 'Error',
        description: 'Failed to get AI response. Please try again.',
        variant: 'destructive',
      });
      return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
    }
  };
  
  return { getAIResponse };
};
