
import { Note } from '@/types/notes';
import { PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NoteDialogFooterProps {
  note: Note;
  isRTL: boolean;
  onPlayAudio: () => void;
}

const NoteDialogFooter = ({ note, isRTL, onPlayAudio }: NoteDialogFooterProps) => {
  // Only render if there's audio to play
  if (!note.audio_url) return null;
  
  return (
    <div className={`flex mb-3 ${isRTL ? 'justify-end' : 'justify-start'}`}>
      <Button 
        onClick={onPlayAudio}
        variant="outline"
        size="sm"
        className="flex items-center text-xs gap-1.5 h-8 bg-background/80 hover:bg-background/95 transition-colors rounded-full pl-2 pr-3 border-border/50"
      >
        <PlayCircle size={15} className="text-primary" />
        <span className="font-medium">Play Recording</span>
      </Button>
    </div>
  );
};

export default NoteDialogFooter;
