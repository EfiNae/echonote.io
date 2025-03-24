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
    console.log("[SHARE DEBUG] Fetching shared note with token:", token);
    
    // Use the public_shared_notes_view to avoid RLS recursion issues
    const { data, error } = await supabase
      .from('public_shared_notes_view')
      .select('*')
      .eq('share_token', token)
      .maybeSingle();

    console.log("[SHARE DEBUG] View query response:", data, "Error:", error);

    if (error) {
      console.error('[SHARE DEBUG] Error fetching from public view:', error);
      return {
        note: null, 
        error: 'This shared link is invalid or has expired',
        debugInfo: {
          ...debugInfo,
          noteFound: false,
          supabaseError: error.message
        }
      };
    }

    if (!data) {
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

    // Check if share link has expired (redundant with view filter but keeping for safety)
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      console.log("[SHARE DEBUG] Share link has expired:", data.expires_at);
      return {
        note: null,
        error: 'This shared link has expired',
        debugInfo: {
          ...debugInfo,
          noteFound: true,
          expiration: data.expires_at,
          noteId: data.id
        }
      };
    }

    console.log("[SHARE DEBUG] Successfully loaded note:", data.title);
    
    // The data from the view already contains all note fields
    return {
      note: data as Note,
      error: null,
      debugInfo: {
        ...debugInfo,
        noteFound: true,
        expiration: data.expires_at || null,
        noteId: data.id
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
