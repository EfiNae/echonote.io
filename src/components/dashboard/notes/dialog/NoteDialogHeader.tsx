
import { X, Pin, Trash2, Share, Copy, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NoteDialogHeaderProps {
  title: string;
  isRTL: boolean;
  isExpanded: boolean;
  onPin: () => void;
  onDelete: () => void;
  onToggleExpand: () => void;
  onClose: () => void;
  onCopy: () => void;
  onShare: () => void;
  onTitleChange?: (title: string) => void;
}

const NoteDialogHeader = ({
  isRTL,
  isExpanded,
  onPin,
  onDelete,
  onToggleExpand,
  onClose,
  onCopy,
  onShare
}: NoteDialogHeaderProps) => {
  return (
    <div className="border-b border-border/20 p-3 flex items-center justify-between bg-background/95 backdrop-blur-sm">
      <div className={`flex items-center space-x-2 ${isRTL ? 'space-x-reverse' : ''}`}>
        <Button
          variant="ghost"
          size="icon"
          onClick={onPin}
          className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8 dark:text-gray-300 dark:hover:text-white"
          title="Pin note"
        >
          <Pin size={16} className="opacity-90 hover:opacity-100 transition-opacity" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onShare}
          className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8 dark:text-gray-300 dark:hover:text-white"
          title="Share note"
        >
          <Share size={16} className="opacity-90 hover:opacity-100 transition-opacity" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onCopy}
          className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8 dark:text-gray-300 dark:hover:text-white"
          title="Copy note"
        >
          <Copy size={16} className="opacity-90 hover:opacity-100 transition-opacity" />
        </Button>
      </div>
      
      <div className={`flex items-center space-x-2 ${isRTL ? 'space-x-reverse' : ''}`}>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleExpand}
          className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8 dark:text-gray-300 dark:hover:text-white"
          title={isExpanded ? "Minimize" : "Maximize"}
        >
          {isExpanded ? 
            <Minimize2 size={16} className="opacity-90 hover:opacity-100 transition-opacity" /> : 
            <Maximize2 size={16} className="opacity-90 hover:opacity-100 transition-opacity" />
          }
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          className="text-destructive/80 hover:text-destructive rounded-full h-8 w-8 dark:text-red-400 dark:hover:text-red-300"
          title="Delete note"
        >
          <Trash2 size={16} className="opacity-90 hover:opacity-100 transition-opacity" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8 dark:text-gray-300 dark:hover:text-white"
          title="Close"
        >
          <X size={16} className="opacity-90 hover:opacity-100 transition-opacity" />
        </Button>
      </div>
    </div>
  );
};

export default NoteDialogHeader;
