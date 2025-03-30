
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
    <div className="border-b border-gray-200 p-4 flex flex-col">
      <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div className={`flex items-center space-x-2 ${isRTL ? 'space-x-reverse' : ''}`}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onPin}
            className="text-gray-500 hover:text-gray-700"
          >
            <Pin size={18} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onShare}
            className="text-gray-500 hover:text-gray-700"
          >
            <Share size={18} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCopy}
            className="text-gray-500 hover:text-gray-700"
          >
            <Copy size={18} />
          </Button>
        </div>
        
        <div className={`flex items-center space-x-2 ${isRTL ? 'space-x-reverse' : ''}`}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleExpand}
            className="text-gray-500 hover:text-gray-700"
          >
            {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="text-red-500 hover:text-red-700"
          >
            <Trash2 size={18} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={18} />
          </Button>
        </div>
      </div>
      
      <div className="mt-2 px-2">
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
