
import { X, Pin, Trash2, Share, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NoteDialogHeaderProps {
  title: string;
  isRTL: boolean;
  onPin: () => void;
  onDelete: () => void;
  onClose: () => void;
  onCopy: () => void;
  onShare: () => void;
  onTitleChange?: (title: string) => void;
}

const NoteDialogHeader = ({
  isRTL,
  onPin,
  onDelete,
  onClose,
  onCopy,
  onShare
}: NoteDialogHeaderProps) => {
  return (
    <div className="relative border-b border-border/30 p-4 flex items-center justify-between bg-gradient-to-r from-background via-surface to-background backdrop-blur-md shadow-sm">
      {/* Left accent bar */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary/80 to-primary" />

      <div className={`flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <Button
          variant="ghost"
          size="icon"
          onClick={onPin}
          className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md h-9 w-9 transition-all duration-fast"
          title="Pin note"
        >
          <Pin size={18} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onShare}
          className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md h-9 w-9 transition-all duration-fast"
          title="Share note"
        >
          <Share size={18} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onCopy}
          className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md h-9 w-9 transition-all duration-fast"
          title="Copy note"
        >
          <Copy size={18} />
        </Button>
      </div>

      <div className={`flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md h-9 w-9 transition-all duration-fast"
          title="Delete note"
        >
          <Trash2 size={18} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground hover:bg-surface rounded-md h-9 w-9 transition-all duration-fast"
          title="Close"
        >
          <X size={20} />
        </Button>
      </div>
    </div>
  );
};

export default NoteDialogHeader;
