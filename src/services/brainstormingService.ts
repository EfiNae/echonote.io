import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { BrainstormingProject } from './projectService';

export interface BrainstormingChat {
  id: string;
  title: string;
  note_ids: string[];
  project_id: string | null;
  created_at: string;
}

export interface CreateChatParams {
  title?: string;
  projectId?: string;
}

export const fetchBrainstormingChats = async (): Promise<BrainstormingChat[]> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  console.log("Fetching brainstorming chats for user:", session.session.user.id);
  
  const { data, error } = await supabase
    .from('brainstorming_chats')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching brainstorming chats:', error);
    throw error;
  }

  console.log("Fetched chats:", data);
  return data as BrainstormingChat[];
};

export const createBrainstormingChat = async (params: CreateChatParams = {}): Promise<BrainstormingChat> => {
  const { title = 'New Brainstorm', projectId = null } = params;
  
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  console.log("Creating new brainstorming chat:", { title, projectId });
  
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

  console.log("Created chat:", data);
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

export const addNotesToBrainstormingChat = async (chatId: string, noteIds: string[]): Promise<BrainstormingChat> => {
  const { data: chat, error: fetchError } = await supabase
    .from('brainstorming_chats')
    .select('note_ids')
    .eq('id', chatId)
    .single();
  
  if (fetchError) {
    console.error('Error fetching chat:', fetchError);
    throw fetchError;
  }
  
  // Combine existing note IDs with new ones, removing duplicates
  const existingNoteIds = chat.note_ids || [];
  const updatedNoteIds = [...new Set([...existingNoteIds, ...noteIds])];
  
  return await updateBrainstormingChat(chatId, { note_ids: updatedNoteIds });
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

export const fetchChatNotes = async (noteIds: string[]): Promise<Note[]> => {
  if (!noteIds || noteIds.length === 0) {
    return [];
  }
  
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .in('id', noteIds);
    
  if (error) {
    console.error('Error fetching notes for chat:', error);
    throw error;
  }
  
  return data as Note[];
};
