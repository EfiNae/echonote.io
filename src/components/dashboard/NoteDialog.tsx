
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useState } from 'react';
import { useNoteDialog } from '@/hooks/useNoteDialog';
import NoteDialogHeader from './notes/dialog/NoteDialogHeader';
import NoteDialogContent from './notes/dialog/NoteDialogContent';
import NoteDialogTranscript from './notes/dialog/NoteDialogTranscript';
import NoteDialogLoading from './notes/dialog/NoteDialogLoading';
import NoteDialogNotFound from './notes/dialog/NoteDialogNotFound';
import { useNoteData } from '@/hooks/useNoteData';
import { useNoteActions } from '@/hooks/useNoteActions';
import DeleteConfirmationDialog from './notes/dialog/DeleteConfirmationDialog';
import { shouldUseRTL } from '@/utils/rtlUtils';
import SaveChangesDialog from './notes/dialog/SaveChangesDialog';

interface NoteDialogProps {
  noteId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NoteDialog = ({ noteId, open, onOpenChange }: NoteDialogProps) => {
  const [showTranscript, setShowTranscript] = useState(false);
  const { note, loading, setNote } = useNoteData(noteId, open);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [pendingClose, setPendingClose] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [unsavedTitle, setUnsavedTitle] = useState<string | null>(null);
  const [unsavedContent, setUnsavedContent] = useState<string | null>(null);
  
  // Use our new useNoteActions hook with confirmation dialog
  const { 
    isDeleting, 
    showDeleteConfirmation,
    handleDeleteNote, 
    handlePinNote,
    openDeleteConfirmation,
    closeDeleteConfirmation
  } = useNoteActions(
    note, 
    setNote, 
    () => onOpenChange(false)
  );
  
  const { 
    isExpanded,
    isSaving,
    handlePlayAudio,
    handleCopyContent,
    handleShareNote,
    handleToggleExpand,
    handleTitleChange,
    handleContentChange 
  } = useNoteDialog();

  // Handle tracking unsaved changes
  const handleHasChanges = (hasChanges: boolean) => {
    setUnsavedChanges(hasChanges);
  };

  // Store title changes but don't save immediately
  const onTitleChange = (newTitle: string) => {
    setUnsavedTitle(newTitle);
    setUnsavedChanges(true);
  };
  
  // Store content changes but don't save immediately
  const onContentChange = (newContent: string) => {
    setUnsavedContent(newContent);
    setUnsavedChanges(true);
  };

  // Handle dialog close with confirmation if there are unsaved changes
  const handleClose = () => {
    if (unsavedChanges) {
      setPendingClose(true);
      setShowSaveDialog(true);
    } else {
      onOpenChange(false);
    }
  };

  // Save changes and close
  const handleSaveAndClose = () => {
    // Save title if changed
    if (unsavedTitle && note?.id) {
      handleTitleChange(note.id, unsavedTitle);
      setNote({ ...note, title: unsavedTitle });
    }
    
    // Save content if changed
    if (unsavedContent && note?.id) {
      handleContentChange(note.id, unsavedContent);
      setNote({ ...note, summary: unsavedContent });
    }
    
    setShowSaveDialog(false);
    onOpenChange(false);
  };

  // Discard changes and close
  const handleDiscardAndClose = () => {
    setShowSaveDialog(false);
    setUnsavedChanges(false);
    onOpenChange(false);
  };

  // Cancel closing
  const handleCancelClose = () => {
    setShowSaveDialog(false);
    setPendingClose(false);
  };

  // Content-specific handlers
  const onPlayAudio = () => {
    if (note?.audio_url) {
      handlePlayAudio(note.audio_url);
    }
  };
  
  const onCopyContent = () => {
    if (note?.summary) {
      handleCopyContent(note.summary);
    }
  };
  
  const onShareNote = () => {
    if (note?.id) {
      handleShareNote(note.id);
    }
  };

  // Determine if the content is RTL - use enhanced detection
  const isRTL = note ? shouldUseRTL(note) : false;
  
  // Log RTL detection for debugging
  if (note) {
    console.log(`NoteDialog RTL detection for "${note.title}": ${isRTL}`);
  }
  
  const langAttribute = isRTL ? 'he' : note?.language || 'en';
  
  // Dialog size based on expanded state
  const dialogSize = isExpanded 
    ? 'max-w-[95vw] w-[95vw] h-[95vh]' 
    : 'max-w-4xl';

  return (
    <>
      <Dialog 
        open={open} 
        onOpenChange={(isOpen) => {
          if (!isOpen && unsavedChanges) {
            setPendingClose(true);
            setShowSaveDialog(true);
          } else if (!isOpen) {
            onOpenChange(false);
          }
        }}
      >
        <DialogContent 
          className={`${dialogSize} h-[90vh] p-0 flex flex-col overflow-hidden`}
          onInteractOutside={(e) => e.preventDefault()}
          dir={isRTL ? "rtl" : "ltr"}
        >
          {loading ? (
            <NoteDialogLoading />
          ) : note ? (
            <>
              <NoteDialogHeader 
                title={note.title}
                isRTL={isRTL}
                isExpanded={isExpanded}
                onPin={handlePinNote}
                onDelete={openDeleteConfirmation}
                onToggleExpand={handleToggleExpand}
                onClose={handleClose}
                onCopy={onCopyContent}
                onShare={onShareNote}
                onTitleChange={onTitleChange}
              />
              
              <NoteDialogContent
                note={note}
                isRTL={isRTL}
                langAttribute={langAttribute}
                onPlayAudio={onPlayAudio}
                onContentChange={onContentChange}
                onHasChanges={handleHasChanges}
              />
              
              <NoteDialogTranscript
                content={note.content}
                isRTL={isRTL}
                showTranscript={showTranscript}
                setShowTranscript={setShowTranscript}
              />
            </>
          ) : (
            <NoteDialogNotFound />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      {note && (
        <DeleteConfirmationDialog
          isOpen={showDeleteConfirmation}
          isDeleting={isDeleting}
          noteTitle={note.title}
          onCancel={closeDeleteConfirmation}
          onConfirm={handleDeleteNote}
        />
      )}

      {/* Save Changes Confirmation Dialog */}
      <SaveChangesDialog
        isOpen={showSaveDialog}
        onSave={handleSaveAndClose}
        onDiscard={handleDiscardAndClose}
        onCancel={handleCancelClose}
      />
    </>
  );
};

export default NoteDialog;
