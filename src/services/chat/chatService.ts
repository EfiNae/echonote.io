
import { supabase } from '@/integrations/supabase/client';
import { BrainstormingChat, CreateChatParams } from './types';

export const fetchBrainstormingChats = async (): Promise<BrainstormingChat[]> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('brainstorming_chats')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching brainstorming chats:', error);
    throw error;
  }

  return data as BrainstormingChat[];
};

export const createBrainstormingChat = async (params: CreateChatParams = {}): Promise<BrainstormingChat> => {
  const { title = 'New Brainstorm', projectId = null } = params;
  
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('brainstorming_chats')
    .insert([{ 
      title, 
      user_id: session.session.user.id,
      note_ids: [],
      project_id: projectId
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating brainstorming chat:', error);
    throw error;
  }

  return data as BrainstormingChat;
};

export const updateBrainstormingChat = async (id: string, updates: Partial<Omit<BrainstormingChat, 'id' | 'created_at'>>): Promise<BrainstormingChat> => {
  const { data, error } = await supabase
    .from('brainstorming_chats')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating brainstorming chat:', error);
    throw error;
  }
  
  return data as BrainstormingChat;
};

export const moveToProject = async (chatId: string, projectId: string | null): Promise<BrainstormingChat> => {
  return await updateBrainstormingChat(chatId, { project_id: projectId });
};

export const deleteBrainstormingChat = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('brainstorming_chats')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting brainstorming chat:', error);
    throw error;
  }
};
