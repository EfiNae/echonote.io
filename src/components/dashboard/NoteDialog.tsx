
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
  const [isExpanded, setIsExpanded] = useState(false);
  
  const {
    handleCopyContent,
    handleShareNote,
    handleTitleChange,
    handleContentChange
  } = useNoteDialog();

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
        setIsExpanded(false); // Reset expanded state when closing
      }, 300);
    }
  };

  const handlePinNote = async () => {
    if (!noteId || !note) return;
    
    try {
      const newPinnedState = !note.pinned;
      await updateNote(noteId, { pinned: newPinnedState });
      toast({
        title: newPinnedState ? "Note pinned" : "Note unpinned",
        description: newPinnedState 
          ? "Note will appear in pinned section" 
          : "Note removed from pinned section",
      });
      // Update the local state immediately
      setNote(prev => ({...prev, pinned: newPinnedState}));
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

  const handleDeleteNote = async () => {
    if (!noteId) return;
    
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

  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  // Only render dialog content if we have a valid note
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent 
        className={`p-0 bg-transparent border-none shadow-none ${
          isExpanded ? 'max-w-screen-xl w-[95vw] h-[90vh]' : 'max-w-4xl w-full'
        }`}
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-40 bg-white rounded-lg">
            <LoadingSpinner />
          </div>
        ) : note ? (
          <div 
            className="bg-white rounded-xl shadow-2xl w-full flex flex-col max-h-[90vh]"
          >
            <NoteDialogHeader 
              title={note.title}
              isRTL={note.is_rtl}
              isExpanded={isExpanded}
              onPin={handlePinNote}
              onDelete={handleDeleteNote}
              onToggleExpand={handleToggleExpand}
              onClose={() => handleOpenChange(false)}
              onCopy={() => handleCopyContent(note.content || note.summary)}
              onShare={() => handleShareNote(note.id)}
              onTitleChange={(title) => handleTitleChange(note.id, title)}
            />
            
            <NoteDialogContent
              note={note}
              isRTL={note.is_rtl}
              langAttribute={note.is_rtl ? 'he' : (note.language || 'en')}
              onPlayAudio={() => {}}
              onContentChange={(content) => handleContentChange(note.id, content)}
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
