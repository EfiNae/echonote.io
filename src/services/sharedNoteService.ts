
import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { SharedNoteDebugInfo } from '@/types/sharedNote';

/**
 * Fetches a shared note by its token
 */
export async function fetchSharedNote(token: string): Promise<{
  note: Note | null;
  error: string | null;
  debugInfo: SharedNoteDebugInfo;
}> {
  const debugInfo: SharedNoteDebugInfo = {
    tokenReceived: token,
    noteFound: false,
    expiration: null
  };

  try {
    // First, get the note_id from shared_notes using the token
    const { data: sharedData, error: sharedError } = await supabase
      .from('shared_notes')
      .select('note_id, expires_at')
      .eq('share_token', token)
      .maybeSingle();

    console.log("[SHARE DEBUG] Shared data response:", sharedData, "Error:", sharedError);

    if (sharedError) {
      console.error('[SHARE DEBUG] Error fetching shared note:', sharedError);
      return {
        note: null, 
        error: 'This shared link is invalid or has expired',
        debugInfo: {
          ...debugInfo,
          noteFound: false,
          supabaseError: sharedError.message
        }
      };
    }

    if (!sharedData || !sharedData.note_id) {
      console.log("[SHARE DEBUG] No shared note found with this token");
      return {
        note: null,
        error: 'This shared link is invalid or has expired',
        debugInfo: {
          ...debugInfo,
          noteFound: false
        }
      };
    }

    // Check if share link has expired
    if (sharedData.expires_at && new Date(sharedData.expires_at) < new Date()) {
      console.log("[SHARE DEBUG] Share link has expired:", sharedData.expires_at);
      return {
        note: null,
        error: 'This shared link has expired',
        debugInfo: {
          ...debugInfo,
          noteFound: true,
          expiration: sharedData.expires_at,
          noteId: sharedData.note_id
        }
      };
    }

    console.log("[SHARE DEBUG] Found shared note with note_id:", sharedData.note_id);

    // Then, get the actual note data
    const { data: noteData, error: noteError } = await supabase
      .from('notes')
      .select('*')
      .eq('id', sharedData.note_id)
      .maybeSingle(); 

    console.log("[SHARE DEBUG] Note data response:", noteData, "Error:", noteError);

    if (noteError) {
      console.error('[SHARE DEBUG] Error fetching note data:', noteError);
      return {
        note: null,
        error: 'Could not load the shared note',
        debugInfo: {
          ...debugInfo,
          noteFound: false,
          supabaseError: noteError.message,
          noteId: sharedData.note_id
        }
      };
    }

    if (!noteData) {
      console.log("[SHARE DEBUG] Note not found with ID:", sharedData.note_id);
      return {
        note: null,
        error: 'The shared note could not be found',
        debugInfo: {
          ...debugInfo,
          noteFound: false,
          noteId: sharedData.note_id
        }
      };
    }

    console.log("[SHARE DEBUG] Successfully loaded note:", noteData.title);
    
    return {
      note: noteData as Note,
      error: null,
      debugInfo: {
        ...debugInfo,
        noteFound: true,
        expiration: sharedData.expires_at || null,
        noteId: sharedData.note_id
      }
    };
  } catch (err) {
    console.error('[SHARE DEBUG] Unexpected error:', err);
    return {
      note: null,
      error: 'An unexpected error occurred',
      debugInfo: {
        ...debugInfo,
        noteFound: false,
        supabaseError: err instanceof Error ? err.message : String(err)
      }
    };
  }
}
