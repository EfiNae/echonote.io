
import { Note } from '@/types/notes';
import NoteDialogHeader from './notes/dialog/NoteDialogHeader';
import NoteDialogContent from './notes/dialog/NoteDialogContent';
import { useNoteDialog } from './notes/dialog/useNoteDialog';
import { useEffect } from 'react';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  const {
    isExpanded,
    noteIsRTL,
    handlePlayAudio,
    handleCopyContent,
    handleShareNote,
    handleToggleExpand,
    handleTitleChange,
    handleContentChange,
    saveChanges,
    langAttribute
  } = useNoteDialog(note, onPin, onDelete);

  // Save changes when the dialog is closed
  const handleClose = () => {
    saveChanges().then(() => {
      onClose();
    });
  };

  // Save changes on unmount
  useEffect(() => {
    return () => {
      saveChanges();
    };
  }, []);

  return (
    <div 
      className={`fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm transition-all duration-300 ${
        isExpanded ? 'p-0' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-dialog-title"
      dir="auto" /* Use auto detection instead of forcing RTL/LTR */
      lang={langAttribute}
    >
      <div 
        className={`bg-white rounded-xl shadow-2xl w-full flex flex-col transition-all duration-300 ${
          isExpanded 
            ? 'max-w-full h-screen rounded-none' 
            : 'max-w-4xl max-h-[90vh]'
        }`}
      >
        <NoteDialogHeader 
          title={note.title}
          isRTL={noteIsRTL}
          isExpanded={isExpanded}
          onPin={() => onPin(note.id, !note.pinned)}
          onDelete={() => onDelete(note.id)}
          onToggleExpand={handleToggleExpand}
          onClose={handleClose}
          onCopy={handleCopyContent}
          onShare={handleShareNote}
          onTitleChange={handleTitleChange}
        />
        
        <NoteDialogContent
          note={note}
          isRTL={noteIsRTL}
          langAttribute={langAttribute}
          onPlayAudio={handlePlayAudio}
          onContentChange={handleContentChange}
        />
      </div>
    </div>
  );
};

export default NoteDialog;
