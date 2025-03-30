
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
    onContentChange(content); // Update parent component with current content
  };

  return (
    <div 
      className="flex-1 overflow-y-auto p-6"
      dir={isRTL ? "rtl" : "ltr"}
      lang={langAttribute}
    >
      {/* More compact metadata placement */}
      <div className="mb-6">
        <NoteDialogFooter 
          note={note} 
          isRTL={isRTL} 
          onPlayAudio={onPlayAudio}
        />
      </div>
      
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
