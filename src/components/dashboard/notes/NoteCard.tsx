
import { useState } from 'react';
import { Book, FileText } from 'lucide-react';
import { formatDate, formatDuration } from '@/utils/dateUtils';
import type { Note } from '@/types/notes';
import { cn } from '@/lib/utils';

interface NoteCardProps {
  note: Note;
  onClick: (note: Note) => void;
  isPinned?: boolean;
  className?: string;
}

const NoteCard = ({ note, onClick, isPinned = false, className }: NoteCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  const truncateText = (text: string, maxLength: number = 100) => {
    if (!text) return '';
    return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
  };

  const renderCardContent = () => {
    // For HTML content, create a clean plain text version for the preview
    if (note.summary) {
      // Create a temporary div to parse HTML content
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = note.summary;
      const textContent = tempDiv.textContent || tempDiv.innerText || '';
      return truncateText(textContent);
    }
    return 'No summary available';
  };

  return (
    <div
      onClick={() => onClick(note)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        'flex flex-col p-4 rounded-lg border border-border/70 bg-card shadow-sm cursor-pointer transition-all duration-200',
        'hover:border-primary/50 hover:shadow-md',
        className
      )}
    >
      <div className="flex justify-between items-start mb-2">
        <div className="flex-1">
          <h3 className="font-medium text-foreground text-lg line-clamp-1">
            {note.title || 'Untitled Note'}
          </h3>
          <div className="flex items-center space-x-1 text-xs text-muted-foreground mt-1">
            <span>{formatDate(note.created_at || '')}</span>
            {note.audio_duration && (
              <>
                <span>•</span>
                <span>{formatDuration(note.audio_duration)}</span>
              </>
            )}
          </div>
        </div>
        <div className={`rounded-full p-1.5 ${note.type === 'document' ? 'bg-blue-100 dark:bg-blue-900/20' : 'bg-purple-100 dark:bg-purple-900/20'}`}>
          {note.type === 'document' ? (
            <FileText size={14} className="text-blue-600 dark:text-blue-400" />
          ) : (
            <Book size={14} className="text-purple-600 dark:text-purple-400" />
          )}
        </div>
      </div>
      
      <div className="mt-2 text-sm text-muted-foreground line-clamp-2">
        {renderCardContent()}
      </div>
    </div>
  );
};

export default NoteCard;
