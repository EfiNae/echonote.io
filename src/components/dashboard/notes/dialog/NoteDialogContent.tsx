
import { Note } from '@/types/notes';
import SummaryDisplay from '../SummaryDisplay';
import NoteDialogFooter from './NoteDialogFooter';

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
  return (
    <div 
      className="flex-1 overflow-auto p-6"
      dir={isRTL ? 'rtl' : 'ltr'}
      lang={langAttribute}
      style={isRTL ? { direction: 'rtl', textAlign: 'right', unicodeBidi: 'plaintext' } : {}}
    >
      <NoteDialogFooter 
        note={note} 
        isRTL={isRTL} 
        onPlayAudio={onPlayAudio} 
      />
      
      <SummaryDisplay 
        summary={note.summary} 
        isRTL={isRTL}
        onChange={onContentChange}
      />
    </div>
  );
};

export default NoteDialogContent;
