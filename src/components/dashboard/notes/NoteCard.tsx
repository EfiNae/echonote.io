
import { Note } from '@/types/notes';
import { formatDate } from '@/utils/textFormatting';
import { Pin } from 'lucide-react';
import { motion } from 'framer-motion';

interface NoteCardProps {
  note: Note;
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, isPinned: boolean) => void;
  variant?: 'default' | 'pinned';
}

const NoteCard = ({ note, onNoteClick, onPinNote, variant = 'default' }: NoteCardProps) => {
  const handlePinToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPinNote(note.id, note.pinned || false);
  };

  // Extract up to 150 characters from the summary for preview
  const summaryPreview = note.summary && note.summary.substring(0, 150) + (note.summary.length > 150 ? '...' : '');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`rounded-xl overflow-hidden cursor-pointer group transition-all duration-200 
        ${variant === 'pinned' 
          ? 'bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-100 dark:border-indigo-800/30'
          : 'bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 hover:border-indigo-200 dark:hover:border-indigo-700 hover:shadow-sm'
        }`}
      onClick={() => onNoteClick(note.id)}
    >
      <div className="p-5">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-medium text-gray-900 dark:text-gray-100 text-lg line-clamp-1">{note.title}</h3>
          <button 
            onClick={handlePinToggle} 
            className={`p-1 rounded-full transition-colors ${
              note.pinned 
                ? 'text-indigo-600 dark:text-indigo-400' 
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
            }`}
            title={note.pinned ? "Unpin note" : "Pin note"}
          >
            <Pin size={16} className={note.pinned ? 'fill-indigo-600 dark:fill-indigo-400' : ''} />
          </button>
        </div>
        
        {/* Fix: Display HTML content properly as plain text */}
        {summaryPreview && (
          <div 
            className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-4"
            dangerouslySetInnerHTML={{ __html: summaryPreview }}
          />
        )}
        
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500 mt-auto">
          <div className="flex items-center">
            {/* Use optional chaining for properties that might not exist */}
            {note.audio_url && (
              <span className="mr-2">Audio</span>
            )}
            {note.created_at && (
              <span>{formatDate(note.created_at)}</span>
            )}
          </div>
          
          {note.group_id && (
            <span className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full text-gray-600 dark:text-gray-400">
              {note.group_id}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default NoteCard;
