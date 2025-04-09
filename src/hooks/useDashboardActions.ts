
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Note } from '@/types/notes';

export const useDashboardActions = (notes: Note[] = []) => {
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [selectedMetaSummary, setSelectedMetaSummary] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Handle note pin toggle
  const handlePinNote = async (noteId: string, isPinned: boolean) => {
    console.log("Toggle pin for note:", noteId, isPinned);
    
    try {
      const { error } = await supabase
        .from('notes')
        .update({ pinned: !isPinned })
        .eq('id', noteId);
        
      if (error) throw error;
      
      // Invalidate and refetch notes queries
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      
      toast({
        title: isPinned ? "Note unpinned" : "Note pinned",
        description: isPinned ? "Note has been unpinned" : "Note has been pinned",
      });
    } catch (error) {
      console.error('Error toggling pin status:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "Failed to update pin status",
      });
    }
  };

  // Find pinned notes
  const pinnedNotes = notes.filter(note => note.pinned);

  return {
    selectedNote,
    setSelectedNote,
    selectedMetaSummary, 
    setSelectedMetaSummary,
    createDialogOpen,
    setCreateDialogOpen,
    handlePinNote,
    pinnedNotes
  };
};
