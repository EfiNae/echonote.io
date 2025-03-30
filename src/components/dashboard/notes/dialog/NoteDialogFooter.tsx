
import { Note } from '@/types/notes';
import { PlayCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface NoteDialogFooterProps {
  note: Note;
  isRTL: boolean;
  onPlayAudio: () => void;
}

const NoteDialogFooter = ({ note, isRTL, onPlayAudio }: NoteDialogFooterProps) => {
  return (
    <div className={`flex mb-5 ${isRTL ? 'justify-end flex-row-reverse' : 'justify-start'}`}>
      <div className={`flex items-center ${isRTL ? 'space-x-reverse space-x-3' : 'space-x-3'}`}>
        {note.audio_url && (
          <Button 
            onClick={onPlayAudio}
            variant="outline"
            size="sm"
            className="flex items-center text-xs gap-1.5 h-8 bg-background/80 hover:bg-background/95 transition-colors rounded-full pl-2 pr-3 border-border/50"
          >
            <PlayCircle size={15} className="text-primary" />
            <span className="font-medium">Play Recording</span>
          </Button>
        )}
        <Badge variant="outline" className="text-xs py-1 px-3 font-normal bg-background/60 border-border/50 rounded-full">
          {note.created_at && new Date(note.created_at).toLocaleDateString()}
          {isRTL ? ' • HE' : note.language && ` • ${note.language.toUpperCase()}`}
        </Badge>
      </div>
    </div>
  );
};

export default NoteDialogFooter;
