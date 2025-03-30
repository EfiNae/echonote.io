
import { Note } from '@/types/notes';
import { PlayCircle, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface NoteDialogFooterProps {
  note: Note;
  isRTL: boolean;
  onPlayAudio: () => void;
}

const NoteDialogFooter = ({ note, isRTL, onPlayAudio }: NoteDialogFooterProps) => {
  return (
    <div className={`flex items-center ${isRTL ? 'justify-end flex-row-reverse' : 'justify-start'}`}>
      <div className="flex items-center gap-2">
        {note.audio_url && (
          <button 
            onClick={onPlayAudio}
            className="flex items-center text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-full px-3 py-1.5 transition-colors"
          >
            <PlayCircle size={14} className={isRTL ? 'ml-1.5' : 'mr-1.5'} />
            <span>Play Recording</span>
          </button>
        )}
        <Badge variant="outline" className="bg-gray-50 text-gray-600 rounded-full text-xs py-0.5 font-normal flex items-center">
          <Calendar size={12} className="mr-1 text-gray-500" />
          {note.created_at && new Date(note.created_at).toLocaleDateString()}
        </Badge>
      </div>
    </div>
  );
};

export default NoteDialogFooter;
