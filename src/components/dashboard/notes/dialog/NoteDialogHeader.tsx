
import { X, Pin, Trash2, Share, Copy, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EditableTitle from '../EditableTitle';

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
  title,
  isRTL,
  isExpanded,
  onPin,
  onDelete,
  onToggleExpand,
  onClose,
  onCopy,
  onShare,
  onTitleChange
}: NoteDialogHeaderProps) => {
  return (
    <div className="border-b border-border/50 p-4 pb-3 flex flex-col bg-background/95 backdrop-blur-sm">
      <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div className={`flex items-center space-x-2 ${isRTL ? 'space-x-reverse' : ''}`}>
          <Button
            variant="ghost"
            size="icon"
            onClick={onPin}
            className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8"
            title="Pin note"
          >
            <Pin size={16} className="opacity-75 hover:opacity-100 transition-opacity" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onShare}
            className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8"
            title="Share note"
          >
            <Share size={16} className="opacity-75 hover:opacity-100 transition-opacity" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCopy}
            className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8"
            title="Copy note"
          >
            <Copy size={16} className="opacity-75 hover:opacity-100 transition-opacity" />
          </Button>
        </div>
        
        <div className={`flex items-center space-x-2 ${isRTL ? 'space-x-reverse' : ''}`}>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleExpand}
            className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8"
            title={isExpanded ? "Minimize" : "Maximize"}
          >
            {isExpanded ? 
              <Minimize2 size={16} className="opacity-75 hover:opacity-100 transition-opacity" /> : 
              <Maximize2 size={16} className="opacity-75 hover:opacity-100 transition-opacity" />
            }
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            className="text-destructive/70 hover:text-destructive rounded-full h-8 w-8"
            title="Delete note"
          >
            <Trash2 size={16} className="opacity-75 hover:opacity-100 transition-opacity" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground rounded-full h-8 w-8"
            title="Close"
          >
            <X size={16} className="opacity-75 hover:opacity-100 transition-opacity" />
          </Button>
        </div>
      </div>
      
      <div className="mt-2 px-2 mb-1">
        <EditableTitle
          initialTitle={title}
          isRTL={isRTL}
          onChange={onTitleChange}
          className={isRTL ? 'text-right' : 'text-left'}
        />
      </div>
    </div>
  );
};

export default NoteDialogHeader;
