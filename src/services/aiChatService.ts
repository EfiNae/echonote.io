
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
  ) => {
    try {
      console.log(`[aiChatService] Calling AI with ${messages.length} context messages`);
      
      // Count system messages containing note content specifically
      const noteContentMessages = messages.filter(msg => 
        msg.role === 'system' && 
        msg.content && 
        (msg.content.includes('Note "') || 
         msg.content.includes('Meta-summary "'))
      );
      
      console.log(`[aiChatService] Note/Meta-summary content messages: ${noteContentMessages.length}`);
      
      // Log detailed info about attached notes and meta-summaries
      if (options.noteIds?.length) {
        console.log(`[aiChatService] Sending ${options.noteIds.length} note IDs to AI: ${options.noteIds.join(', ')}`);
      }
      
      if (options.metaSummaryIds?.length) {
        console.log(`[aiChatService] Sending ${options.metaSummaryIds.length} meta-summary IDs to AI: ${options.metaSummaryIds.join(', ')}`);
      }
      
      // Filter visible messages for the API request, but ensure note content is included
      const contextMessages = messages.map(msg => {
        // For system messages with note content, make sure they're included even if marked hidden
        const isNoteOrMetaSummaryMsg = msg.role === 'system' && 
                                      msg.content && 
                                      (msg.content.includes('Note "') || 
                                       msg.content.includes('Meta-summary "'));
                                       
        // Only include the message if it's not hidden or if it's a note/meta-summary content message
        if (!msg.isHidden || isNoteOrMetaSummaryMsg) {
          return {
            role: msg.role,
            content: msg.content
          };
        }
        return null;
      }).filter(Boolean); // Remove any null values
      
      console.log('[aiChatService] Invoking chat-completion edge function');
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
      console.log(`[aiChatService] Edge function call completed in ${endTime - startTime}ms`);
      
      if (error) {
        console.error('[aiChatService] Error calling chat-completion:', error);
        console.error('[aiChatService] Error details:', JSON.stringify(error));
        
        toast({
          title: 'Error',
          description: 'Failed to get AI response. Please try again.',
          variant: 'destructive',
        });
        throw new Error(`Failed to call AI service: ${error.message}`);
      }
      
      if (!data || !data.response) {
        console.error('[aiChatService] Invalid response format from AI assistant:', data);
        toast({
          title: 'Error',
          description: 'Received invalid response format. Please try again.',
          variant: 'destructive',
        });
        throw new Error('Invalid response format from AI assistant');
      }
      
      console.log(`[aiChatService] Received AI response with ${data.response.length} characters`);
      return { 
        response: data.response,
        webSearchUsed: data.webSearchUsed
      };
    } catch (error) {
      console.error('[aiChatService] Error in aiChatService.getChatCompletion:', error);
      throw error; // Re-throw to allow for proper error handling upstream
    }
  },
  
  /**
   * Get initial AI response for a new chat
   */
  getInitialResponse: async (message: string): Promise<string> => {
    try {
      console.log('[aiChatService] Getting initial AI response for new chat');
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { messages: [{ role: 'user', content: message }] }
      });
      
      if (error) {
        console.error('[aiChatService] Error calling AI assistant for initial response:', error);
        return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
      }
      
      return data.response;
    } catch (error) {
      console.error('[aiChatService] Error getting initial AI response:', error);
      return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
    }
  }
};
