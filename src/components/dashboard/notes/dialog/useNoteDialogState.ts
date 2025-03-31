
import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Note } from '@/types/notes';

export function useNoteDialogState(
  note: Note | null, 
  setNote: (note: Note) => void,
  open: boolean,
  onOpenChange: (open: boolean) => void
) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [pendingClose, setPendingClose] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [unsavedTitle, setUnsavedTitle] = useState<string | null>(null);
  const [unsavedContent, setUnsavedContent] = useState<string | null>(null);
  const queryClient = useQueryClient();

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

  // Effect to reset unsaved changes state when dialog opens with a different note
  useEffect(() => {
    if (open && note) {
      setUnsavedChanges(false);
      setUnsavedTitle(null);
      setUnsavedContent(null);
    }
    
    // Reset states when the dialog is closed
    if (!open) {
      setPendingClose(false);
      setShowSaveDialog(false);
      setUnsavedChanges(false);
    }
  }, [open, note?.id]);

  return {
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
  };
}
