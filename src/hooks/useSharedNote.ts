
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { useToast } from '@/hooks/use-toast';
import { isRTL } from '@/utils/textFormatting';

export interface SharedNoteState {
  note: Note | null;
  loading: boolean;
  error: string | null;
  noteIsRTL: boolean;
  debugInfo?: {
    tokenReceived: string | null;
    noteFound: boolean;
    expiration: string | null;
    supabaseError?: string;
    noteId?: string;
  };
}

export function useSharedNote(token: string | undefined) {
  const [state, setState] = useState<SharedNoteState>({
    note: null,
    loading: true,
    error: null,
    noteIsRTL: false,
    debugInfo: {
      tokenReceived: token || null,
      noteFound: false,
      expiration: null
    }
  });
  const { toast } = useToast();

  useEffect(() => {
    const fetchSharedNote = async () => {
      try {
        if (!token) {
          console.log("[SHARE DEBUG] No token provided in URL");
          setState(prev => ({
            ...prev,
            error: 'Invalid share link',
            loading: false,
            debugInfo: {
              ...prev.debugInfo,
              tokenReceived: null
            }
          }));
          return;
        }

        console.log("[SHARE DEBUG] Fetching shared note with token:", token);
        
        // First, get the note_id from shared_notes using the token
        const { data: sharedData, error: sharedError } = await supabase
          .from('shared_notes')
          .select('note_id, expires_at')
          .eq('share_token', token)
          .maybeSingle();

        console.log("[SHARE DEBUG] Shared data response:", sharedData, "Error:", sharedError);

        if (sharedError) {
          console.error('[SHARE DEBUG] Error fetching shared note:', sharedError);
          toast({
            title: "Error accessing shared note",
            description: "There was a problem retrieving this shared note.",
            variant: "destructive"
          });
          setState(prev => ({
            ...prev,
            error: 'This shared link is invalid or has expired',
            loading: false,
            debugInfo: {
              ...prev.debugInfo,
              noteFound: false,
              supabaseError: sharedError.message
            }
          }));
          return;
        }

        if (!sharedData || !sharedData.note_id) {
          console.log("[SHARE DEBUG] No shared note found with this token");
          setState(prev => ({
            ...prev,
            error: 'This shared link is invalid or has expired',
            loading: false,
            debugInfo: {
              ...prev.debugInfo,
              noteFound: false
            }
          }));
          return;
        }

        // Check if share link has expired
        if (sharedData.expires_at && new Date(sharedData.expires_at) < new Date()) {
          console.log("[SHARE DEBUG] Share link has expired:", sharedData.expires_at);
          setState(prev => ({
            ...prev,
            error: 'This shared link has expired',
            loading: false,
            debugInfo: {
              ...prev.debugInfo,
              noteFound: true,
              expiration: sharedData.expires_at,
              noteId: sharedData.note_id
            }
          }));
          return;
        }

        console.log("[SHARE DEBUG] Found shared note with note_id:", sharedData.note_id);

        // Then, get the actual note data using a public access pattern
        // Important: This query should bypass RLS since we're explicitly allowing access via the share token
        const { data: noteData, error: noteError } = await supabase
          .from('notes')
          .select('*')
          .eq('id', sharedData.note_id)
          .maybeSingle(); 

        console.log("[SHARE DEBUG] Note data response:", noteData, "Error:", noteError);

        if (noteError) {
          console.error('[SHARE DEBUG] Error fetching note data:', noteError);
          toast({
            title: "Error loading shared note",
            description: "There was an issue retrieving the shared note data.",
            variant: "destructive"
          });
          setState(prev => ({
            ...prev,
            error: 'Could not load the shared note',
            loading: false,
            debugInfo: {
              ...prev.debugInfo,
              noteFound: false,
              supabaseError: noteError.message,
              noteId: sharedData.note_id
            }
          }));
          return;
        }

        if (!noteData) {
          console.log("[SHARE DEBUG] Note not found with ID:", sharedData.note_id);
          setState(prev => ({
            ...prev,
            error: 'The shared note could not be found',
            loading: false,
            debugInfo: {
              ...prev.debugInfo,
              noteFound: false,
              noteId: sharedData.note_id
            }
          }));
          return;
        }

        console.log("[SHARE DEBUG] Successfully loaded note:", noteData.title);
        
        // Check if note has RTL content
        const summaryHasRTL = isRTL(noteData.summary || '');
        const titleHasRTL = isRTL(noteData.title || '');
        const shouldBeRTL = summaryHasRTL || titleHasRTL || noteData.is_rtl;
        
        setState({
          note: noteData as Note,
          loading: false,
          error: null,
          noteIsRTL: shouldBeRTL,
          debugInfo: {
            tokenReceived: token,
            noteFound: true,
            expiration: sharedData.expires_at || null,
            noteId: sharedData.note_id
          }
        });
      } catch (err) {
        console.error('[SHARE DEBUG] Unexpected error:', err);
        toast({
          title: "Error occurred",
          description: "An unexpected error occurred while loading the shared note.",
          variant: "destructive"
        });
        setState(prev => ({
          ...prev,
          error: 'An unexpected error occurred',
          loading: false,
          debugInfo: {
            ...prev.debugInfo,
            noteFound: false,
            supabaseError: err instanceof Error ? err.message : String(err)
          }
        }));
      }
    };

    fetchSharedNote();
  }, [token, toast]);

  return state;
}
