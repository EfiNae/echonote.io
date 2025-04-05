
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { fetchChatNotes } from '@/services/brainstormingService';
import { fetchChatMetaSummaries } from '@/services/metaSummaryService';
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
      let metaSummaryIds: string[] = [];
      let metaSummaryDiscussion = false;
      
      if (chatId) {
        try {
          // Get attached notes
          const notes = await fetchChatNotes(chatId);
          noteIds = notes.map(note => note.id);
          console.log(`Found ${noteIds.length} attached notes for chat ${chatId}`);
          
          // Get attached meta-summaries
          const metaSummaries = await fetchChatMetaSummaries(chatId);
          metaSummaryIds = metaSummaries.map(ms => ms.id);
          console.log(`Found ${metaSummaryIds.length} attached meta-summaries for chat ${chatId}`);
          
          // Check if the last message was attaching a meta-summary
          const lastUserMessage = messages
            .filter(m => m.role === 'user')
            .slice(-1)[0]?.content?.toLowerCase() || "";
          
          // If the last message mentioned attaching a meta-summary and we have meta-summaries
          if (
            (lastUserMessage.includes("attach") || lastUserMessage.includes("added") || lastUserMessage.includes("linked")) && 
            (lastUserMessage.includes("meta") || lastUserMessage.includes("summary")) &&
            metaSummaryIds.length > 0
          ) {
            console.log("Detected meta-summary attachment in last message, enabling discussion mode");
            metaSummaryDiscussion = true;
          }
        } catch (error) {
          console.error('Error fetching attachments for chat:', error);
        }
      }
      
      // Check if this chat has already received the full context
      // We'll use sessionStorage to track this on a per-chat basis
      const sessionKey = `chat-${chatId}-context-sent`;
      const contextAlreadySent = sessionStorage.getItem(sessionKey) === 'true';
      
      // Only set isFirstMessage to true if it's actually the first message AND
      // we haven't already sent the context in this session
      const shouldSendFullContext = isFirstMessage && !contextAlreadySent;
      
      console.log(
        `Context info - chatId: ${chatId}, ` +
        `isFirstMessage: ${isFirstMessage}, ` + 
        `contextAlreadySent: ${contextAlreadySent}, ` +
        `shouldSendFullContext: ${shouldSendFullContext}, ` +
        `metaSummaryDiscussion: ${metaSummaryDiscussion}`
      );
      
      // Call our edge function with chatId, noteIds, and metaSummaryIds
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { 
          messages: contextMessages,
          chatId: chatId,
          noteIds: noteIds,
          metaSummaryIds: metaSummaryIds,
          isFirstMessage: shouldSendFullContext,
          contextAlreadySent: contextAlreadySent,
          metaSummaryDiscussion: metaSummaryDiscussion
        }
      });
      
      // If this was the first successful message with notes or meta-summaries, mark context as sent
      if (shouldSendFullContext && !error && (noteIds.length > 0 || metaSummaryIds.length > 0)) {
        sessionStorage.setItem(sessionKey, 'true');
        console.log(`Marked full context as sent for chat ${chatId}`);
      }
      
      if (error) {
        console.error('Error calling AI assistant:', error);
        
        // Log more detailed error information if available
        if (error.message) console.error('Error message:', error.message);
        if (error.details) console.error('Error details:', error.details);
        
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
      // Log the detailed error structure for debugging
      if (error instanceof Error) {
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      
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
