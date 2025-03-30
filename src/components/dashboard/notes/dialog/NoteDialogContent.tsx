
import { Note } from '@/types/notes';
import SummaryDisplay from '../SummaryDisplay';
import NoteDialogFooter from './NoteDialogFooter';
import { useRef, useState } from 'react';
import EditableTitle from '../EditableTitle';

interface NoteDialogContentProps {
  note: Note;
  isRTL: boolean;
  langAttribute: string;
  onPlayAudio: () => void;
  onContentChange: (content: string) => void;
  onHasChanges: (hasChanges: boolean) => void;
  onTitleChange: (title: string) => void;
}

const NoteDialogContent = ({ 
  note, 
  isRTL, 
  langAttribute, 
  onPlayAudio,
  onContentChange,
  onHasChanges,
  onTitleChange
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
      className="flex-1 overflow-y-auto p-4 pb-4 bg-background/95"
      dir={isRTL ? "rtl" : "ltr"}
      lang={langAttribute}
    >
      <div className="mb-0">
        <EditableTitle 
          initialTitle={note.title}
          isRTL={isRTL}
          onChange={onTitleChange}
          className={`${isRTL ? 'text-right' : 'text-left'} text-2xl md:text-4xl mb-0 pb-0`}
        />
      </div>
      
      {note.audio_url && (
        <NoteDialogFooter 
          note={note} 
          isRTL={isRTL} 
          onPlayAudio={onPlayAudio}
        />
      )}
      
      <div className="mt-0">
        <SummaryDisplay 
          summary={note.summary || ''} 
          isRTL={isRTL}
          onChange={handleContentUpdate}
          onHasChanges={handleHasChanges}
          showHeader={false}
        />
      </div>
    </div>
  );
};

export default NoteDialogContent;
