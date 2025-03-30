
import { Note } from '@/types/notes';
import { shouldUseRTL } from '@/utils/rtlUtils';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { DialogTitle } from '@/components/ui/dialog';
import NoteDialogHeader from './NoteDialogHeader';
import NoteDialogContent from './NoteDialogContent';
import NoteDialogTranscript from './NoteDialogTranscript';

interface NoteDialogContainerProps {
  note: Note;
  onPlayAudio: () => void;
  onCopyContent: () => void;
  onShareNote: () => void;
  onToggleExpand: () => void;
  onClose: () => void;
  openDeleteConfirmation: () => void;
  handlePinNote: () => void;
  isExpanded: boolean;
  showTranscript: boolean;
  setShowTranscript: (show: boolean) => void;
  onContentChange: (content: string) => void;
  onHasChanges: (hasChanges: boolean) => void;
  onTitleChange: (title: string) => void;
}

const NoteDialogContainer = ({
  note,
  onPlayAudio,
  onCopyContent,
  onShareNote,
  onToggleExpand,
  onClose,
  openDeleteConfirmation,
  handlePinNote,
  isExpanded,
  showTranscript,
  setShowTranscript,
  onContentChange,
  onHasChanges,
  onTitleChange
}: NoteDialogContainerProps) => {
  // Determine if the content is RTL - use enhanced detection
  const isRTL = shouldUseRTL(note);
  
  // Log RTL detection for debugging
  console.log(`NoteDialog RTL detection for "${note.title}": ${isRTL}`);
  
  const langAttribute = isRTL ? 'he' : note?.language || 'en';
  
  return (
    <>
      {/* Add hidden DialogTitle for accessibility */}
      <VisuallyHidden>
        <DialogTitle>
          {note?.title || 'Note Details'}
        </DialogTitle>
      </VisuallyHidden>

      <NoteDialogHeader 
        title=""
        isRTL={isRTL}
        isExpanded={isExpanded}
        onPin={handlePinNote}
        onDelete={openDeleteConfirmation}
        onToggleExpand={onToggleExpand}
        onClose={onClose}
        onCopy={onCopyContent}
        onShare={onShareNote}
      />
      
      <NoteDialogContent
        note={note}
        isRTL={isRTL}
        langAttribute={langAttribute}
        onPlayAudio={onPlayAudio}
        onContentChange={onContentChange}
        onHasChanges={onHasChanges}
        onTitleChange={onTitleChange}
      />
      
      <NoteDialogTranscript
        content={note.content}
        isRTL={isRTL}
        showTranscript={showTranscript}
        setShowTranscript={setShowTranscript}
      />
    </>
  );
};

export default NoteDialogContainer;
