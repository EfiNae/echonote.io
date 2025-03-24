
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
}

export function useSharedNote(token: string | undefined) {
  const [state, setState] = useState<SharedNoteState>({
    note: null,
    loading: true,
    error: null,
    noteIsRTL: false
  });
  const { toast } = useToast();

  useEffect(() => {
    const fetchSharedNote = async () => {
      try {
        if (!token) {
          console.log("No token provided in URL");
          setState(prev => ({
            ...prev,
            error: 'Invalid share link',
            loading: false
          }));
          return;
        }

        console.log("Fetching shared note with token:", token);
        
        // First, get the note_id from shared_notes using the token
        const { data: sharedData, error: sharedError } = await supabase
          .from('shared_notes')
          .select('note_id, expires_at')
          .eq('share_token', token)
          .maybeSingle();

        console.log("Shared data response:", sharedData, "Error:", sharedError);

        if (sharedError) {
          console.error('Error fetching shared note:', sharedError);
          toast({
            title: "Error accessing shared note",
            description: "There was a problem retrieving this shared note.",
            variant: "destructive"
          });
          setState(prev => ({
            ...prev,
            error: 'This shared link is invalid or has expired',
            loading: false
          }));
          return;
        }

        if (!sharedData || !sharedData.note_id) {
          console.log("No shared note found with this token");
          setState(prev => ({
            ...prev,
            error: 'This shared link is invalid or has expired',
            loading: false
          }));
          return;
        }

        // Check if share link has expired
        if (sharedData.expires_at && new Date(sharedData.expires_at) < new Date()) {
          console.log("Share link has expired:", sharedData.expires_at);
          setState(prev => ({
            ...prev,
            error: 'This shared link has expired',
            loading: false
          }));
          return;
        }

        console.log("Found shared note with note_id:", sharedData.note_id);

        // Then, get the actual note data
        const { data: noteData, error: noteError } = await supabase
          .from('notes')
          .select('*')
          .eq('id', sharedData.note_id)
          .maybeSingle(); 

        console.log("Note data response:", noteData, "Error:", noteError);

        if (noteError) {
          console.error('Error fetching note data:', noteError);
          toast({
            title: "Error loading shared note",
            description: "There was an issue retrieving the shared note data.",
            variant: "destructive"
          });
          setState(prev => ({
            ...prev,
            error: 'Could not load the shared note',
            loading: false
          }));
          return;
        }

        if (!noteData) {
          console.log("Note not found with ID:", sharedData.note_id);
          setState(prev => ({
            ...prev,
            error: 'The shared note could not be found',
            loading: false
          }));
          return;
        }

        console.log("Successfully loaded note:", noteData.title);
        
        // Check if note has RTL content
        const summaryHasRTL = isRTL(noteData.summary || '');
        const titleHasRTL = isRTL(noteData.title || '');
        const shouldBeRTL = summaryHasRTL || titleHasRTL || noteData.is_rtl;
        
        setState({
          note: noteData as Note,
          loading: false,
          error: null,
          noteIsRTL: shouldBeRTL
        });
      } catch (err) {
        console.error('Unexpected error:', err);
        toast({
          title: "Error occurred",
          description: "An unexpected error occurred while loading the shared note.",
          variant: "destructive"
        });
        setState(prev => ({
          ...prev,
          error: 'An unexpected error occurred',
          loading: false
        }));
      }
    };

    fetchSharedNote();
  }, [token, toast]);

  return state;
}
