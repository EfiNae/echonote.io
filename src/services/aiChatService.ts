
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { ChatMessage } from '@/hooks/chat/types';

/**
 * Service for handling AI chat completions via the edge function
 */
export const aiChatService = {
  /**
   * Get AI response from the edge function
   */
  getChatCompletion: async (
    messages: ChatMessage[],
    options: {
      chatId?: string;
      noteIds?: string[];
      metaSummaryIds?: string[];
      isFirstMessage?: boolean;
      contextAlreadySent?: boolean;
      enableWebSearch?: boolean;
    }
  ): Promise<{ response: string; webSearchUsed?: boolean }> {
    try {
      console.log(`Calling AI with ${messages.length} context messages`);
      console.log(
        `Context info - chatId: ${options.chatId}, ` +
        `isFirstMessage: ${options.isFirstMessage}, ` + 
        `contextAlreadySent: ${options.contextAlreadySent}, ` +
        `metaSummaryIds: ${options.metaSummaryIds?.length || 0}`
      );
      
      // Filter only visible messages (non-hidden) for the API request
      const contextMessages = messages
        .filter(msg => !msg.isHidden)
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }));
      
      console.log('Invoking chat-completion edge function');
      const startTime = Date.now();
      
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { 
          messages: contextMessages,
          chatId: options.chatId,
          noteIds: options.noteIds || [],
          metaSummaryIds: options.metaSummaryIds || [],
          isFirstMessage: options.isFirstMessage,
          contextAlreadySent: options.contextAlreadySent,
          enableWebSearch: options.enableWebSearch
        }
      });
      
      const endTime = Date.now();
      console.log(`Edge function call completed in ${endTime - startTime}ms`);
      console.log('Edge function response:', data);
      
      if (error) {
        console.error('Error calling chat-completion:', error);
        console.error('Error details:', JSON.stringify(error));
        
        toast({
          title: 'Error',
          description: 'Failed to get AI response. Please try again.',
          variant: 'destructive',
        });
        throw new Error(`Failed to call AI service: ${error.message}`);
      }
      
      if (!data || !data.response) {
        console.error('Invalid response format from AI assistant:', data);
        toast({
          title: 'Error',
          description: 'Received invalid response format. Please try again.',
          variant: 'destructive',
        });
        throw new Error('Invalid response format from AI assistant');
      }
      
      console.log(`Received AI response with ${data.response.length} characters`);
      return { 
        response: data.response,
        webSearchUsed: data.webSearchUsed
      };
    } catch (error) {
      console.error('Error in aiChatService.getChatCompletion:', error);
      throw error; // Re-throw to allow for proper error handling upstream
    }
  },
  
  /**
   * Get initial AI response for a new chat
   */
  getInitialResponse: async (message: string): Promise<string> => {
    try {
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { messages: [{ role: 'user', content: message }] }
      });
      
      if (error) {
        console.error('Error calling AI assistant for initial response:', error);
        return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
      }
      
      return data.response;
    } catch (error) {
      console.error('Error getting initial AI response:', error);
      return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
    }
  }
};
