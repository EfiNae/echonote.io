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

export const addNotesToBrainstormingChat = async ({ chatId, noteIds }: { chatId: string, noteIds: string[] }): Promise<void> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }
  
  // First, get the current notes to preserve existing ones and prevent duplicates
  const { data: chat, error: fetchError } = await supabase
    .from('brainstorming_chats')
    .select('note_ids')
    .eq('id', chatId)
    .single();
  
  if (fetchError) {
    console.error('Error fetching chat:', fetchError);
    throw fetchError;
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
    
    // Also update the note_ids field in the chats table for backward compatibility
    const existingNoteIds = chat.note_ids || [];
    const updatedNoteIds = [...new Set([...existingNoteIds, ...noteIds])];
    
    const { error: updateError } = await supabase
      .from('brainstorming_chats')
      .update({ note_ids: updatedNoteIds })
      .eq('id', chatId);
    
    if (updateError) {
      console.error('Error updating chat note_ids:', updateError);
      throw updateError;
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
    
    // Also update the note_ids field in the chats table for backward compatibility
    const { data: chat, error: fetchError } = await supabase
      .from('brainstorming_chats')
      .select('note_ids')
      .eq('id', chatId)
      .single();
    
    if (fetchError) {
      console.error('Error fetching chat:', fetchError);
      throw fetchError;
    }
    
    if (chat.note_ids) {
      const updatedNoteIds = chat.note_ids.filter(id => id !== noteId);
      
      const { error: updateError } = await supabase
        .from('brainstorming_chats')
        .update({ note_ids: updatedNoteIds })
        .eq('id', chatId);
      
      if (updateError) {
        console.error('Error updating chat note_ids:', updateError);
        throw updateError;
      }
      
      console.log(`Updated note_ids in brainstorming_chats`);
    }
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
      // Try to get note IDs from the legacy note_ids field
      const { data: chat, error: chatError } = await supabase
        .from('brainstorming_chats')
        .select('note_ids')
        .eq('id', chatId)
        .single();
        
      if (chatError) {
        console.error('Error fetching chat note_ids:', chatError);
        throw chatError;
      }
      
      if (!chat?.note_ids || chat.note_ids.length === 0) {
        return [];
      }
      
      // Fetch the notes using the legacy note_ids
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .in('id', chat.note_ids);
        
      if (error) {
        console.error('Error fetching notes for chat:', error);
        throw error;
      }
      
      return data as Note[];
    }
    
    // Get unique note IDs from the attachedNotes result
    const noteIds = attachedNotes.map(item => item.note_id);
    
    if (noteIds.length === 0) {
      return [];
    }
    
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
