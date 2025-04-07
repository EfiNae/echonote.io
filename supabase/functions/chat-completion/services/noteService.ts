
import { supabaseClient } from '../utils/supabaseClient.ts';

export interface Note {
  id: string;
  title: string;
  content?: string;
  summary?: string;
}

// Get notes attached to a specific chat
export async function getNotesForChat(chatId: string): Promise<Note[]> {
  try {
    console.log(`[noteService] Fetching notes for chat: ${chatId}`);
    
    // First, get the note IDs attached to this chat
    const { data: attachedNotes, error: attachedError } = await supabaseClient
      .from('chat_attached_notes')
      .select('note_id')
      .eq('chat_id', chatId);
      
    if (attachedError) {
      console.error('[noteService] Error fetching chat_attached_notes:', attachedError);
      return [];
    }
    
    console.log(`[noteService] Found ${attachedNotes?.length || 0} attached note IDs`);
    
    if (!attachedNotes || attachedNotes.length === 0) {
      return [];
    }
    
    // Extract note IDs
    const noteIds = attachedNotes.map(n => n.note_id);
    
    // Then, get the actual notes
    const { data: notes, error: notesError } = await supabaseClient
      .from('notes')
      .select('id, title, content, summary')
      .in('id', noteIds);
      
    if (notesError) {
      console.error('[noteService] Error fetching notes:', notesError);
      return [];
    }
    
    console.log(`[noteService] Successfully fetched ${notes?.length || 0} notes`);
    return notes || [];
  } catch (error) {
    console.error('[noteService] Unexpected error in getNotesForChat:', error);
    return [];
  }
}
