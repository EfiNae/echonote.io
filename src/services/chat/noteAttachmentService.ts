
import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';

/**
 * Adds notes to a brainstorming chat
 */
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
  
  // Add the notes to the chat_attached_notes table using direct inserts instead of RPC
  for (const noteId of noteIds) {
    const { error: insertError } = await supabase
      .from('chat_attached_notes')
      .insert({
        chat_id: chatId,
        note_id: noteId,
        user_id: session.session.user.id
      });
      
    if (insertError) {
      console.error('Error inserting attached note:', insertError);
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
};

/**
 * Removes a note from a chat
 */
export const removeNoteFromChat = async (chatId: string, noteId: string): Promise<void> => {
  // Using direct delete instead of RPC
  const { error: deleteError } = await supabase
    .from('chat_attached_notes')
    .delete()
    .eq('chat_id', chatId)
    .eq('note_id', noteId);
    
  if (deleteError) {
    console.error('Error removing note from chat:', deleteError);
    throw deleteError;
  }
  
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
  }
};

/**
 * Fetches all notes attached to a chat
 */
export const fetchChatNotes = async (chatId: string): Promise<Note[]> => {
  // Fetch from chat_attached_notes table directly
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
};
