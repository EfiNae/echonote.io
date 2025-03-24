import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { SharedNoteState } from '@/types/sharedNote';
import { fetchSharedNote } from '@/services/sharedNoteService';
import { shouldUseRTL } from '@/utils/rtlUtils';
import { Note } from '@/types/notes';

/**
 * Hook for retrieving and displaying a shared note
 */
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
    const loadSharedNote = async () => {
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

      try {
        const { note, error, debugInfo } = await fetchSharedNote(token);
        
        if (error) {
          toast({
            title: "Error accessing shared note",
            description: error,
            variant: "destructive"
          });
          
          setState({
            note: null,
            loading: false,
            error,
            noteIsRTL: false,
            debugInfo
          });
          return;
        }
        
        // Determine if note content is RTL
        const noteIsRTL = shouldUseRTL(note);
        
        setState({
          note,
          loading: false,
          error: null,
          noteIsRTL,
          debugInfo
        });
      } catch (err) {
        console.error('[SHARE DEBUG] Error in useSharedNote:', err);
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

    loadSharedNote();
  }, [token, toast]);

  return state;
}
