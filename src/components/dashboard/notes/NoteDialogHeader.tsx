
import { Edit, Trash2, Maximize2, Minimize2, X } from 'lucide-react';

interface NoteDialogHeaderProps {
  title: string;
  isRTL: boolean;
  isExpanded: boolean;
  onPin: () => void;
  onDelete: () => void;
  onToggleExpand: () => void;
  onClose: () => void;
}

const NoteDialogHeader = ({ 
  title, 
  isRTL, 
  isExpanded, 
  onPin, 
  onDelete, 
  onToggleExpand, 
  onClose 
}: NoteDialogHeaderProps) => {
  return (
    <div className={`flex justify-between items-center p-5 border-b bg-white sticky top-0 z-10 ${
      isRTL ? 'flex-row-reverse' : 'flex-row'
    }`}>
      <div className="flex items-center">
        <h3 className={`font-semibold text-xl text-gray-800 ${
          isRTL ? 'text-right' : 'text-left'
        }`} dir={isRTL ? 'rtl' : 'ltr'}>
          {title}
        </h3>
      </div>
      <div className={`flex items-center space-x-2 ${
        isRTL ? 'flex-row-reverse space-x-reverse' : ''
      }`}>
        <button className="p-2 text-gray-500 hover:text-indigo-600 transition-colors rounded-lg hover:bg-gray-100">
          <Edit size={18} />
        </button>
        <button 
          className="p-2 text-gray-500 hover:text-amber-500 transition-colors rounded-lg hover:bg-gray-100"
          onClick={onPin}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <button 
          className="p-2 text-gray-500 hover:text-red-600 transition-colors rounded-lg hover:bg-gray-100"
          onClick={onDelete}
        >
          <Trash2 size={18} />
        </button>
        <button
          onClick={onToggleExpand}
          className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100"
        >
          {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <button 
          onClick={onClose}
          className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100 ml-2"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};

export default NoteDialogHeader;
