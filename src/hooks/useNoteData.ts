
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { useToast } from '@/hooks/use-toast';

export function useNoteData(noteId: string | null, open: boolean) {
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  
  useEffect(() => {
    const fetchNoteData = async () => {
      if (!noteId) return;
      
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('notes')
          .select('*')
          .eq('id', noteId)
          .single();
          
        if (error) throw error;
        
        setNote(data);
      } catch (error) {
        console.error('Error fetching note:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load note details",
        });
      } finally {
        setLoading(false);
      }
    };
    
    if (open && noteId) {
      fetchNoteData();
    } else {
      // Reset note when dialog closes
      setNote(null);
    }
  }, [noteId, open, toast]);
  
  return { note, loading, setNote };
}
