
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage } from './types';

// Define the database response type to match what we actually receive
interface ChatMessageRow {
  id: string;
  chat_id: string;
  role: string;
  content: string;
  created_at: string;
  is_hidden?: boolean;
}

export const useChatStorage = (chatId?: string) => {
  // Save a message to the database
  const saveMessage = async (message: ChatMessage): Promise<void> => {
    if (!chatId) return;
    
    try {
      console.log(`Saving ${message.role} message to database, hidden: ${message.isHidden}`);
      
      // For system messages containing note content, ensure is_hidden is false
      let isHidden = message.isHidden;
      if (message.role === 'system' && 
          message.content && 
          (message.content.includes('Note "') || 
           message.content.includes('Meta-summary "'))) {
        // These messages should never be hidden from the AI
        isHidden = false;
        console.log('Note/Meta-summary content message detected - ensuring it is not hidden');
      }
      
      const { error } = await supabase
        .from('brainstorming_chat_messages')
        .insert({
          chat_id: chatId,
          role: message.role,
          content: message.content,
          is_hidden: isHidden
        });
        
      if (error) {
        throw error;
      }
    } catch (error) {
      console.error(`Error saving ${message.role} message to database:`, error);
      throw error;
    }
  };
  
  // Load messages from the database
  const loadMessages = async (): Promise<ChatMessage[]> => {
    if (!chatId) return [];
    
    try {
      const { data, error } = await supabase
        .from('brainstorming_chat_messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });
        
      if (error) {
        throw error;
      }
      
      if (data && data.length > 0) {
        console.log(`Loaded ${data.length} messages from database for chat ${chatId}`);
        
        // Cast the data to our defined row type
        const typedData = data as ChatMessageRow[];
        
        return typedData.map(msg => {
          // Detect if this is a note content message
          const isNoteContent = msg.role === 'system' && 
                               msg.content && 
                               (msg.content.includes('Note "') || 
                                msg.content.includes('Meta-summary "'));
                                
          // If it's a note content message, make sure it's not hidden
          const isHidden = isNoteContent ? false : msg.is_hidden;
          
          return {
            id: msg.id,
            role: msg.role as 'user' | 'assistant' | 'system',
            content: msg.content,
            timestamp: msg.created_at,
            // Default to system messages being hidden if is_hidden is not defined
            isHidden: msg.is_hidden === undefined ? (msg.role === 'system' && !isNoteContent) : isHidden
          };
        });
      }
      
      return [];
    } catch (error) {
      console.error('Error loading messages:', error);
      return [];
    }
  };
  
  return { saveMessage, loadMessages };
};
