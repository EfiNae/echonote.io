
import { useState } from 'react';
import { Note } from '@/types/notes';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export function useNoteActions(note: Note | null, setNote: (note: Note) => void, onClose: () => void) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const queryClient = useQueryClient();
  
  // Open delete confirmation dialog
  const openDeleteConfirmation = () => {
    setShowDeleteConfirmation(true);
  };
  
  // Close delete confirmation dialog
  const closeDeleteConfirmation = () => {
    setShowDeleteConfirmation(false);
  };
  
  // Handle actual note deletion after confirmation
  const handleDeleteNote = async () => {
    if (!note) return;
    
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', note.id);
        
      if (error) throw error;
      
      // Invalidate and refetch notes queries
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      
      toast({
        title: "Note deleted",
        description: "Note has been deleted successfully",
      });
      
      closeDeleteConfirmation();
      onClose();
    } catch (error) {
      console.error('Error deleting note:', error);
      toast({
        variant: "destructive",
        title: "Delete failed",
        description: "Failed to delete note",
      });
    } finally {
      setIsDeleting(false);
    }
  };
  
  // Handle note pin toggle
  const handlePinNote = async () => {
    if (!note) return;
    
    try {
      const { error } = await supabase
        .from('notes')
        .update({ pinned: !note.pinned })
        .eq('id', note.id);
        
      if (error) throw error;
      
      setNote({ ...note, pinned: !note.pinned });
      
      // Invalidate and refetch notes queries
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      
      toast({
        title: note.pinned ? "Note unpinned" : "Note pinned",
        description: note.pinned ? "Note has been unpinned" : "Note has been pinned",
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

  return {
    isDeleting,
    showDeleteConfirmation,
    handleDeleteNote,
    handlePinNote,
    openDeleteConfirmation,
    closeDeleteConfirmation
  };
}
