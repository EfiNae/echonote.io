
import { useState } from 'react';
import { Note } from '@/types/notes';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export function useNoteActions(note: Note | null, setNote: (note: Note) => void, onClose: () => void) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  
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
      
      toast({
        title: "Note deleted",
        description: `"${note.title}" has been successfully removed`,
      });
      
      closeDeleteConfirmation();
      onClose();
    } catch (error) {
      console.error('Error deleting note:', error);
      toast({
        variant: "destructive",
        title: "Delete failed",
        description: "There was an error deleting this note. Please try again.",
      });
    } finally {
      setIsDeleting(false);
    }
  };
  
  // Handle note pin toggle
  const handlePinNote = async () => {
    if (!note) return;
    
    setIsPinning(true);
    try {
      const newPinnedStatus = !note.pinned;
      
      const { error } = await supabase
        .from('notes')
        .update({ pinned: newPinnedStatus })
        .eq('id', note.id);
        
      if (error) throw error;
      
      setNote({ ...note, pinned: newPinnedStatus });
      
      toast({
        title: newPinnedStatus ? "Note pinned" : "Note unpinned",
        description: newPinnedStatus 
          ? "Note has been pinned to the top of your dashboard" 
          : "Note has been unpinned",
      });
    } catch (error) {
      console.error('Error toggling pin status:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "Failed to update pin status. Please try again.",
      });
    } finally {
      setIsPinning(false);
    }
  };

  return {
    isDeleting,
    isPinning,
    showDeleteConfirmation,
    handleDeleteNote,
    handlePinNote,
    openDeleteConfirmation,
    closeDeleteConfirmation
  };
}
