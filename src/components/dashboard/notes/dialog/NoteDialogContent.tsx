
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
      className="flex-1 overflow-y-auto p-6 pb-6 bg-gradient-to-br from-background via-surface/30 to-background text-foreground"
      dir={isRTL ? "rtl" : "ltr"}
      lang={langAttribute}
    >
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
          <EditableTitle
            initialTitle={note.title}
            isRTL={isRTL}
            onChange={onTitleChange}
            className={isRTL ? 'text-right' : 'text-left'}
          />
        </div>

        {note.audio_url && (
          <div className="mb-4">
            <NoteDialogFooter
              note={note}
              isRTL={isRTL}
              onPlayAudio={onPlayAudio}
            />
          </div>
        )}

        <div className="mt-2 text-foreground bg-card/40 rounded-lg p-6 shadow-sm border border-border/20 focus-within:outline-none focus-within:ring-0">
          <SummaryDisplay
            summary={note.summary || ''}
            isRTL={isRTL}
            onChange={handleContentUpdate}
            onHasChanges={handleHasChanges}
            showHeader={false}
          />
        </div>
      </div>
    </div>
  );
};

export default NoteDialogContent;
