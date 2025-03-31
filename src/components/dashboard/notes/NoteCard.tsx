
import { Note } from '@/types/notes';
import { MoreVertical } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { isRTL } from '@/utils/rtlDetection';

interface NoteCardProps {
  note: Note;
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, pinned: boolean) => void;
  variant?: 'default' | 'pinned';
}

const NoteCard = ({ note, onNoteClick, onPinNote, variant = 'default' }: NoteCardProps) => {
  const isPinned = variant === 'pinned';
  
  // Strip HTML tags from summary for display in card
  const cleanSummary = note.summary?.replace(/<\/?[^>]+(>|$)/g, "") || "";
  
  // Determine the correct language to display
  const detectedRTL = isRTL(cleanSummary || note.title || "");
  // If we detect RTL or the note is marked as RTL, display Hebrew, otherwise use the stored language
  const displayLanguage = detectedRTL || note.is_rtl ? "HE" : (note.language?.toUpperCase() || "EN");
  
  // Determine text alignment based on language
  const textAlignment = detectedRTL || note.is_rtl ? "text-right" : "text-left";
  const contentDirection = detectedRTL || note.is_rtl ? "rtl" : "ltr";
  
  return (
    <div 
      className={`bg-white dark:bg-gray-800 note-card rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col border border-gray-100 dark:border-gray-700 ${
        isPinned ? 'h-64' : ''
      }`}
      style={!isPinned ? { minHeight: '200px', maxHeight: '280px' } : undefined}
      onClick={() => onNoteClick(note.id)}
      dir={contentDirection}
    >
      <div className="p-5 flex-1 flex flex-col h-full">
        <div className="flex justify-between items-start mb-3">
          <h3 className={`font-semibold text-gray-900 dark:text-gray-100 note-card-title line-clamp-2 ${isPinned ? 'text-lg' : ''} ${textAlignment}`}>
            {note.title}
          </h3>
          <button 
            className="text-gray-400 dark:text-gray-300 hover:text-gray-600 dark:hover:text-white flex-shrink-0 p-1"
            onClick={(e) => {
              e.stopPropagation();
              onPinNote(note.id, note.pinned);
            }}
          >
            <MoreVertical size={16} />
          </button>
        </div>
        
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 flex items-center">
          <span>{formatDate(note.created_at)}</span>
          <span className="ml-2 px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded text-[10px] uppercase">
            {displayLanguage}
          </span>
        </p>
        
        <p className={`text-sm text-gray-700 dark:text-gray-200 note-card-content line-clamp-4 flex-1 ${textAlignment}`}>{cleanSummary}</p>
        
        {!isPinned && (
          <div className="flex justify-between items-center pt-3 mt-auto border-t border-gray-100 dark:border-gray-700">
            <span className="text-xs px-2 py-1 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full">
              {note.type}
            </span>
            <div className="flex items-center space-x-2">
              <button 
                className={`text-gray-300 dark:text-gray-500 hover:text-amber-400 dark:hover:text-amber-300 ${note.pinned ? 'text-amber-400 dark:text-amber-300' : ''}`}
                title={note.pinned ? "Unpin note" : "Pin note"}
                onClick={(e) => {
                  e.stopPropagation();
                  onPinNote(note.id, note.pinned);
                }}
                aria-label={note.pinned ? "Unpin note" : "Pin note"}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill={note.pinned ? "currentColor" : "none"} xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteCard;
