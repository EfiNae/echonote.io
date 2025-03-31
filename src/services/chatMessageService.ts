
import { supabase } from '@/integrations/supabase/client';

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
}

export const fetchChatMessages = async (chatId: string): Promise<ChatMessage[]> => {
  const { data, error } = await supabase
    .from('brainstorming_chat_messages')
    .select('*')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true });
  
  if (error) {
    console.error('Error fetching chat messages:', error);
    throw error;
  }
  
  return data as ChatMessage[];
};

export const createChatMessage = async (message: Omit<ChatMessage, 'id' | 'created_at'>): Promise<ChatMessage> => {
  const { data, error } = await supabase
    .from('brainstorming_chat_messages')
    .insert([message])
    .select()
    .single();
  
  if (error) {
    console.error('Error creating chat message:', error);
    throw error;
  }
  
  return data as ChatMessage;
};

export const createChatWithFirstMessage = async (
  message: string,
  title: string = 'Untitled Chat',
  projectId: string | null = null
): Promise<{ chat: any, message: ChatMessage }> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }
  
  // Start a transaction
  const { data: chat, error: chatError } = await supabase
    .from('brainstorming_chats')
    .insert([{
      title,
      user_id: session.session.user.id,
      note_ids: [],
      project_id: projectId
    }])
    .select()
    .single();
  
  if (chatError) {
    console.error('Error creating chat:', chatError);
    throw chatError;
  }
  
  // Create the first message
  const { data: chatMessage, error: messageError } = await supabase
    .from('brainstorming_chat_messages')
    .insert([{
      chat_id: chat.id,
      role: 'user',
      content: message
    }])
    .select()
    .single();
  
  if (messageError) {
    console.error('Error creating first message:', messageError);
    throw messageError;
  }
  
  return { chat, message: chatMessage as ChatMessage };
};
