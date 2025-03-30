
import { useNoteData } from '@/hooks/useNoteData';
import { useNoteActions } from '@/hooks/useNoteActions';
import { useNoteDialog } from '@/hooks/useNoteDialog';
import NoteDialogWrapper from './notes/dialog/NoteDialogWrapper';
import { useNoteDialogState } from './notes/dialog/useNoteDialogState';

interface NoteDialogProps {
  noteId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NoteDialog = ({ noteId, open, onOpenChange }: NoteDialogProps) => {
  // Get note data with details
  const { note, loading, setNote } = useNoteData(noteId, open);
  
  // Get note action handlers
  const { 
    isDeleting, 
    showDeleteConfirmation,
    handleDeleteNote, 
    handlePinNote,
    openDeleteConfirmation,
    closeDeleteConfirmation
  } = useNoteActions(note, setNote, () => onOpenChange(false));
  
  // Get dialog UI handlers
  const { 
    isExpanded,
    handlePlayAudio,
    handleCopyContent,
    handleShareNote,
    handleToggleExpand
  } = useNoteDialog();
  
  // Get state management hooks for the dialog
  const {
    showTranscript,
    setShowTranscript,
    unsavedChanges,
    setUnsavedChanges,
    pendingClose,
    setPendingClose,
    showSaveDialog,
    setShowSaveDialog,
    unsavedTitle,
    unsavedContent,
    queryClient,
    handleHasChanges,
    onTitleChange,
    onContentChange,
    handleClose
  } = useNoteDialogState(note, setNote, open, onOpenChange);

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

  return (
    <NoteDialogWrapper
      noteId={noteId}
      open={open}
      onOpenChange={onOpenChange}
      note={note}
      setNote={setNote}
      loading={loading}
      isDeleting={isDeleting}
      showDeleteConfirmation={showDeleteConfirmation}
      isExpanded={isExpanded}
      unsavedChanges={unsavedChanges}
      showTranscript={showTranscript}
      showSaveDialog={showSaveDialog}
      pendingClose={pendingClose}
      unsavedTitle={unsavedTitle}
      unsavedContent={unsavedContent}
      queryClient={queryClient}
      setShowTranscript={setShowTranscript}
      setShowSaveDialog={setShowSaveDialog}
      setPendingClose={setPendingClose}
      setUnsavedChanges={setUnsavedChanges}
      onPlayAudio={onPlayAudio}
      onCopyContent={onCopyContent}
      onShareNote={onShareNote}
      onToggleExpand={handleToggleExpand}
      handlePinNote={handlePinNote}
      openDeleteConfirmation={openDeleteConfirmation}
      closeDeleteConfirmation={closeDeleteConfirmation}
      handleDeleteNote={handleDeleteNote}
      handleClose={handleClose}
      onContentChange={onContentChange}
      onHasChanges={handleHasChanges}
      onTitleChange={onTitleChange}
    />
  );
};

export default NoteDialog;
