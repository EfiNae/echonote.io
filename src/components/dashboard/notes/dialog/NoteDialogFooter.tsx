
import { Note } from '@/types/notes';
import { PlayCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface NoteDialogFooterProps {
  note: Note;
  isRTL: boolean;
  onPlayAudio: () => void;
}

const NoteDialogFooter = ({ note, isRTL, onPlayAudio }: NoteDialogFooterProps) => {
  return (
    <div className={`flex mb-6 ${isRTL ? 'justify-end flex-row-reverse' : 'justify-start'}`}>
      <div className={`flex items-center ${isRTL ? 'space-x-reverse space-x-3' : 'space-x-3'}`}>
        {note.audio_url && (
          <button 
            onClick={onPlayAudio}
            className="flex items-center text-xs text-gray-700 bg-gray-100 rounded-full px-3 py-1 hover:bg-gray-200 transition-colors"
          >
            <PlayCircle size={14} className={isRTL ? 'ml-1.5' : 'mr-1.5'} />
            <span>Play Recording</span>
          </button>
        )}
        <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0">
          {note.created_at && new Date(note.created_at).toLocaleDateString()}
          {/* Always force HE language tag for RTL content */}
          {isRTL ? ' • HE' : note.language && ` • ${note.language.toUpperCase()}`}
        </Card>
      </div>
    </div>
  );
};

export default NoteDialogFooter;
