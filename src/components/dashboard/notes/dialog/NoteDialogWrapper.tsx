
import { Dialog, DialogContent } from '@/components/ui/dialog';
import NoteDialogLoading from './NoteDialogLoading';
import NoteDialogNotFound from './NoteDialogNotFound';
import DeleteConfirmationDialog from './DeleteConfirmationDialog';
import { Note } from '@/types/notes';
import NoteDialogSaveHandler from './NoteDialogSaveHandler';
import NoteDialogContainer from './NoteDialogContainer';

interface NoteDialogWrapperProps {
  noteId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note: Note | null;
  setNote: (note: Note) => void;
  loading: boolean;
  isDeleting: boolean;
  showDeleteConfirmation: boolean;
  isExpanded: boolean;
  unsavedChanges: boolean;
  showTranscript: boolean;
  showSaveDialog: boolean;
  pendingClose: boolean;
  unsavedTitle: string | null;
  unsavedContent: string | null;
  queryClient: any;
  setShowTranscript: (show: boolean) => void;
  setShowSaveDialog: (show: boolean) => void;
  setPendingClose: (pending: boolean) => void;
  setUnsavedChanges: (hasChanges: boolean) => void;
  onPlayAudio: () => void;
  onCopyContent: () => void;
  onShareNote: () => void;
  onToggleExpand: () => void;
  handlePinNote: () => void;
  openDeleteConfirmation: () => void;
  closeDeleteConfirmation: () => void;
  handleDeleteNote: () => void;
  handleClose: () => void;
  onContentChange: (content: string) => void;
  onHasChanges: (hasChanges: boolean) => void;
  onTitleChange: (title: string) => void;
}

const NoteDialogWrapper = ({
  noteId,
  open,
  onOpenChange,
  note,
  setNote,
  loading,
  isDeleting,
  showDeleteConfirmation,
  isExpanded,
  unsavedChanges,
  showTranscript,
  showSaveDialog,
  pendingClose,
  unsavedTitle,
  unsavedContent,
  queryClient,
  setShowTranscript,
  setShowSaveDialog,
  setPendingClose,
  setUnsavedChanges,
  onPlayAudio,
  onCopyContent,
  onShareNote,
  onToggleExpand,
  handlePinNote,
  openDeleteConfirmation,
  closeDeleteConfirmation,
  handleDeleteNote,
  handleClose,
  onContentChange,
  onHasChanges,
  onTitleChange
}: NoteDialogWrapperProps) => {
  // Dialog size based on expanded state
  const dialogSize = isExpanded 
    ? 'max-w-[95vw] w-[95vw] h-[95vh]' 
    : 'max-w-4xl';

  // Determine RTL direction for dialog
  const isRTL = note ? shouldUseRTL(note) : false;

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
            <NoteDialogContainer
              note={note}
              onPlayAudio={onPlayAudio}
              onCopyContent={onCopyContent}
              onShareNote={onShareNote}
              onToggleExpand={onToggleExpand}
              onClose={handleClose}
              openDeleteConfirmation={openDeleteConfirmation}
              handlePinNote={handlePinNote}
              isExpanded={isExpanded}
              showTranscript={showTranscript}
              setShowTranscript={setShowTranscript}
              onContentChange={onContentChange}
              onHasChanges={onHasChanges}
              onTitleChange={onTitleChange}
            />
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
      <NoteDialogSaveHandler
        isOpen={showSaveDialog}
        note={note}
        unsavedTitle={unsavedTitle}
        unsavedContent={unsavedContent}
        setNote={setNote}
        setUnsavedChanges={setUnsavedChanges}
        onClose={() => {
          setShowSaveDialog(false);
          setPendingClose(false);
          onOpenChange(false);
        }}
        onCancel={() => {
          setShowSaveDialog(false);
          setPendingClose(false);
        }}
        queryClient={queryClient}
      />
    </>
  );
};

export default NoteDialogWrapper;

function shouldUseRTL(note: Note): boolean {
  return !!note.is_rtl;
}
