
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
      className="flex-1 overflow-y-auto p-6 pt-3 pb-4 bg-background/95"
      dir={isRTL ? "rtl" : "ltr"}
      lang={langAttribute}
    >
      <div className="mb-2">
        <EditableTitle 
          initialTitle={note.title}
          isRTL={isRTL}
          onChange={onTitleChange}
          className={isRTL ? 'text-right' : 'text-left'}
        />
      </div>
      
      {note.audio_url && (
        <div className="mb-3">
          <NoteDialogFooter 
            note={note} 
            isRTL={isRTL} 
            onPlayAudio={onPlayAudio}
          />
        </div>
      )}
      
      <SummaryDisplay 
        summary={note.summary || ''} 
        isRTL={isRTL}
        onChange={handleContentUpdate}
        onHasChanges={handleHasChanges}
        showHeader={false}
      />
    </div>
  );
};

export default NoteDialogContent;
