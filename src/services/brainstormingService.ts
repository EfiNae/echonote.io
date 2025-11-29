import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { BrainstormingProject } from './projectService';

export interface BrainstormingChat {
  id: string;
  title: string;
  project_id: string | null;
  persona_id: string | null;
  created_at: string;
}

export interface CreateChatParams {
  title?: string;
  projectId?: string;
  personaId?: string;
}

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
  const { title = 'New Brainstorm', projectId = null, personaId = null } = params;

  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('brainstorming_chats')
    .insert([{
      title,
      user_id: session.session.user.id,
      project_id: projectId,
      persona_id: personaId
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
  try {
    const { data, error } = await supabase
      .from('brainstorming_chats')
      .update({ project_id: projectId })
      .eq('id', chatId)
      .select()
      .single();

    if (error) {
      console.error('Error moving chat to project:', error);
      throw error;
    }

    return data as BrainstormingChat;
  } catch (error) {
    console.error('Error in moveToProject:', error);
    throw new Error(`Failed to move chat to project: ${error.message || 'Unknown error'}`);
  }
};

export const updateChatPersona = async (chatId: string, personaId: string): Promise<BrainstormingChat> => {
  try {
    const { data, error } = await supabase
      .from('brainstorming_chats')
      .update({ persona_id: personaId })
      .eq('id', chatId)
      .select()
      .single();

    if (error) {
      console.error('Error updating chat persona:', error);
      throw error;
    }

    return data as BrainstormingChat;
  } catch (error) {
    console.error('Error in updateChatPersona:', error);
    throw new Error(`Failed to update chat persona: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Get the web search override setting for a specific chat
 */
export const getChatWebSearchSetting = async (chatId: string): Promise<boolean | null> => {
  const { data, error } = await supabase
    .from('brainstorming_chats')
    .select('web_search_enabled')
    .eq('id', chatId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching chat web search setting:', error);
    return null;
  }

  return data?.web_search_enabled ?? null;
};

/**
 * Update the web search override setting for a specific chat
 */
export const updateChatWebSearchSetting = async (
  chatId: string,
  enabled: boolean | null
): Promise<void> => {
  const { error } = await supabase
    .from('brainstorming_chats')
    .update({ web_search_enabled: enabled })
    .eq('id', chatId);

  if (error) {
    console.error('Error updating chat web search setting:', error);
    throw error;
  }

  console.log(`Chat web search setting updated to: ${enabled}`);
};

export const addNotesToBrainstormingChat = async ({ chatId, noteIds }: { chatId: string, noteIds: string[] }): Promise<void> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  try {
    // Add the notes to the chat_attached_notes table using direct insert
    const notesToAdd = noteIds.map(noteId => ({
      chat_id: chatId,
      note_id: noteId,
      user_id: session.session.user.id
    }));

    if (notesToAdd.length > 0) {
      const { error: insertError } = await supabase
        .from('chat_attached_notes')
        .insert(notesToAdd);

      if (insertError) {
        console.error('Error inserting attached notes:', insertError);
        throw insertError;
      }
    }
  } catch (error) {
    console.error('Error in addNotesToBrainstormingChat:', error);
    throw new Error(`Failed to attach notes: ${error.message || 'Unknown error'}`);
  }
};

export const removeNoteFromChat = async ({ chatId, noteId }: { chatId: string; noteId: string }): Promise<void> => {
  try {
    console.log(`Removing note ${noteId} from chat ${chatId}`);

    // First, ensure we have an active session
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) {
      throw new Error('Not authenticated');
    }

    // Using direct delete query for the chat_attached_notes table
    const { error: deleteError, count } = await supabase
      .from('chat_attached_notes')
      .delete({ count: 'exact' })
      .eq('chat_id', chatId)
      .eq('note_id', noteId);

    if (deleteError) {
      console.error('Error removing note from chat:', deleteError);
      throw deleteError;
    }

    console.log(`Deleted ${count} records from chat_attached_notes`);
  } catch (error) {
    console.error('Error in removeNoteFromChat:', error);
    throw new Error(`Failed to remove note: ${error.message || 'Unknown error'}`);
  }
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

export const fetchChatNotes = async (chatId: string): Promise<Note[]> => {
  try {
    // Using direct query to fetch attached notes
    const { data: attachedNotes, error: attachedNotesError } = await supabase
      .from('chat_attached_notes')
      .select('note_id')
      .eq('chat_id', chatId);

    if (attachedNotesError) {
      console.error('Error fetching attached notes:', attachedNotesError);
      throw attachedNotesError;
    }

    if (!attachedNotes || attachedNotes.length === 0) {
      return [];
    }

    // Get unique note IDs from the attachedNotes result
    const noteIds = attachedNotes.map(item => item.note_id);

    // Fetch the notes
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .in('id', noteIds);

    if (error) {
      console.error('Error fetching notes for chat:', error);
      throw error;
    }

    return data as Note[];
  } catch (error) {
    console.error('Error in fetchChatNotes:', error);
    throw new Error(`Failed to fetch notes: ${error.message || 'Unknown error'}`);
  }
};
