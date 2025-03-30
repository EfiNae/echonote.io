
import { Note } from '@/types/notes';
import SummaryDisplay from '../SummaryDisplay';
import NoteDialogFooter from './NoteDialogFooter';
import { useRef, useState } from 'react';

interface NoteDialogContentProps {
  note: Note;
  isRTL: boolean;
  langAttribute: string;
  onPlayAudio: () => void;
  onContentChange: (content: string) => void;
  onHasChanges: (hasChanges: boolean) => void;
}

const NoteDialogContent = ({ 
  note, 
  isRTL, 
  langAttribute, 
  onPlayAudio,
  onContentChange,
  onHasChanges
}: NoteDialogContentProps) => {
  // Track current content
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const contentRef = useRef<string>("");

  // Track changes in the summary content
  const handleHasChanges = (hasChanges: boolean) => {
    setHasUnsavedChanges(hasChanges);
    onHasChanges(hasChanges);
  };

  // Store content to save later
  const handleContentUpdate = (content: string) => {
    contentRef.current = content;
  };

  // Called when user confirms they want to save
  const saveContent = () => {
    if (contentRef.current) {
      onContentChange(contentRef.current);
    }
  };

  return (
    <div 
      className={`flex-1 overflow-y-auto p-6`}
      dir={isRTL ? "rtl" : "ltr"}
      lang={langAttribute}
    >
      <NoteDialogFooter 
        note={note} 
        isRTL={isRTL} 
        onPlayAudio={onPlayAudio}
      />
      
      <SummaryDisplay 
        summary={note.summary || ''} 
        isRTL={isRTL}
        onChange={handleContentUpdate}
        onHasChanges={handleHasChanges}
      />
    </div>
  );
};

export default NoteDialogContent;
