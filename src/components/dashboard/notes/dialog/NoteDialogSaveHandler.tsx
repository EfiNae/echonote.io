
import { Note } from '@/types/notes';
import SaveChangesDialog from './SaveChangesDialog';
import { useNoteDialog } from '@/hooks/useNoteDialog';

interface NoteDialogSaveHandlerProps {
  isOpen: boolean;
  note: Note | null;
  unsavedTitle: string | null;
  unsavedContent: string | null;
  setNote: (note: Note) => void;
  setUnsavedChanges: (hasChanges: boolean) => void;
  onClose: () => void;
  onCancel: () => void;
  queryClient: any;
}

const NoteDialogSaveHandler = ({
  isOpen,
  note,
  unsavedTitle,
  unsavedContent,
  setNote,
  setUnsavedChanges,
  onClose,
  onCancel,
  queryClient
}: NoteDialogSaveHandlerProps) => {
  const { handleTitleChange, handleContentChange } = useNoteDialog();
  
  // Save changes and close
  const handleSaveAndClose = async () => {
    try {
      console.log("Saving changes before closing...");
      
      // Save title if changed
      if (unsavedTitle && note?.id) {
        console.log("Saving title:", unsavedTitle);
        await handleTitleChange(note.id, unsavedTitle);
      }
      
      // Save content if changed
      if (unsavedContent && note?.id) {
        console.log("Saving content:", unsavedContent.substring(0, 50) + "...");
        await handleContentChange(note.id, unsavedContent);
      }
      
      // Update local note object to reflect changes
      if (note && (unsavedTitle || unsavedContent)) {
        setNote({
          ...note,
          title: unsavedTitle || note.title,
          summary: unsavedContent || note.summary
        });
        
        // Force refresh of notes lists
        queryClient.invalidateQueries({ queryKey: ['notes'] });
      }
      
      setUnsavedChanges(false);
      onClose();
    } catch (error) {
      console.error("Error saving changes:", error);
      // Still close even if there's an error
      onClose();
    }
  };

  // Discard changes and close
  const handleDiscardAndClose = () => {
    setUnsavedChanges(false);
    onClose();
  };

  return (
    <SaveChangesDialog
      isOpen={isOpen}
      onSave={handleSaveAndClose}
      onDiscard={handleDiscardAndClose}
      onCancel={onCancel}
    />
  );
};

export default NoteDialogSaveHandler;
