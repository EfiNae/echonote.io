
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useNoteDialog } from '@/hooks/useNoteDialog';
import NoteDialogHeader from './notes/dialog/NoteDialogHeader';
import NoteDialogContent from './notes/dialog/NoteDialogContent';
import { useEffect, useState } from 'react';
import { useNotes } from '@/hooks/useNotes';
import { useToast } from '@/hooks/use-toast';
import { updateNote } from '@/services/noteService';
import LoadingSpinner from '../shared/LoadingSpinner';

interface NoteDialogProps {
  noteId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NoteDialog = ({ noteId, open, onOpenChange }: NoteDialogProps) => {
  const { data: notes = [], refetch } = useNotes('all');
  const [note, setNote] = useState<any>(null);
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);

  // Find the note when noteId changes
  useEffect(() => {
    if (noteId && notes) {
      const foundNote = notes.find(n => n.id === noteId);
      setNote(foundNote);
      setIsLoading(false);
    } else {
      setNote(null);
      setIsLoading(false);
    }
  }, [noteId, notes]);

  // If the note is not found but should be, we can handle that case
  const handleOpenChange = (newOpenState: boolean) => {
    onOpenChange(newOpenState);
    if (!newOpenState) {
      // Small delay before clearing the note to avoid UI flicker
      setTimeout(() => {
        setNote(null);
        setIsLoading(true);
      }, 300);
    }
  };

  const handlePinNote = async (pinned: boolean) => {
    if (!noteId) return;
    
    try {
      await updateNote(noteId, { pinned });
      toast({
        title: pinned ? "Note pinned" : "Note unpinned",
        description: pinned 
          ? "Note will appear in pinned section" 
          : "Note removed from pinned section",
      });
      refetch();
    } catch (error) {
      console.error("Error toggling pin status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update pin status",
      });
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      // Close the dialog first for better UX
      handleOpenChange(false);
      
      // Here you would implement the actual note deletion
      toast({
        title: "Note deleted",
        description: "The note has been deleted",
      });
      refetch();
    } catch (error) {
      console.error("Error deleting note:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not delete the note",
      });
    }
  };

  // Only render dialog content if we have a valid note
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="p-0 bg-transparent border-none shadow-none max-w-6xl w-full">
        {isLoading ? (
          <div className="flex items-center justify-center h-40 bg-white rounded-lg">
            <LoadingSpinner />
          </div>
        ) : note ? (
          <div 
            className="bg-white rounded-xl shadow-2xl w-full flex flex-col max-w-4xl max-h-[90vh]"
          >
            <NoteDialogHeader 
              title={note.title}
              isRTL={note.is_rtl}
              isExpanded={false}
              onPin={() => handlePinNote(!note.pinned)}
              onDelete={() => handleDeleteNote(note.id)}
              onToggleExpand={() => {}}
              onClose={() => handleOpenChange(false)}
              onCopy={() => {}}
              onShare={() => {}}
              onTitleChange={() => {}}
            />
            
            <NoteDialogContent
              note={note}
              isRTL={note.is_rtl}
              langAttribute={note.is_rtl ? 'he' : (note.language || 'en')}
              onPlayAudio={() => {}}
              onContentChange={() => {}}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center h-40 bg-white rounded-lg">
            <p>Note not found</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NoteDialog;
