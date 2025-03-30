
import { Note } from '@/types/notes';
import SummaryDisplay from '../SummaryDisplay';
import NoteDialogFooter from './NoteDialogFooter';
import { useCallback, useState } from 'react';
import { debounce } from 'lodash';

interface NoteDialogContentProps {
  note: Note;
  isRTL: boolean;
  langAttribute: string;
  onPlayAudio: () => void;
  onContentChange: (content: string) => void;
}

const NoteDialogContent = ({ 
  note, 
  isRTL, 
  langAttribute, 
  onPlayAudio,
  onContentChange
}: NoteDialogContentProps) => {
  // Track if we're currently editing to prevent unnecessary saves
  const [isEditing, setIsEditing] = useState(false);
  
  // Wrap content change in useCallback to maintain reference stability
  const handleContentChange = useCallback((content: string) => {
    onContentChange(content);
    // Indicate successful save
    setIsEditing(false);
  }, [onContentChange]);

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
        onChange={handleContentChange}
      />
    </div>
  );
};

export default NoteDialogContent;
