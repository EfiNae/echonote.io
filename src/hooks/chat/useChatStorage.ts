
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage } from './types';

export const useChatStorage = (chatId?: string) => {
  // Save a message to the database
  const saveMessage = async (message: ChatMessage): Promise<void> => {
    if (!chatId) return;
    
    try {
      await supabase
        .from('brainstorming_chat_messages')
        .insert({
          chat_id: chatId,
          role: message.role,
          content: message.content,
          is_hidden: message.isHidden
        });
    } catch (error) {
      console.error(`Error saving ${message.role} message to database:`, error);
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
        return data.map(msg => ({
          id: msg.id,
          role: msg.role as 'user' | 'assistant' | 'system',
          content: msg.content,
          timestamp: msg.created_at,
          isHidden: msg.is_hidden || msg.role === 'system' // Hide system messages from UI
        }));
      }
      
      return [];
    } catch (error) {
      console.error('Error loading messages:', error);
      return [];
    }
  };
  
  return { saveMessage, loadMessages };
};
