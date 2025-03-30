
import { Note } from '@/types/notes';
import { formatDate } from '@/utils/textFormatting';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Pin, CalendarDays, Clock, File } from 'lucide-react';

interface NoteCardProps {
  note: Note;
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, pinned: boolean) => void;
  variant?: 'default' | 'pinned';
}

const NoteCard = ({ note, onNoteClick, onPinNote, variant = 'default' }: NoteCardProps) => {
  // Extract a snippet of text from HTML content
  const extractTextSnippet = (html: string | null | undefined, maxLength = 120): string => {
    if (!html) return "No content available";
    // Remove HTML tags
    const text = html.replace(/<[^>]*>/g, '');
    // Trim and add ellipsis if needed
    return text.length > maxLength ? `${text.substring(0, maxLength).trim()}...` : text;
  };

  // Get the first icon based on note type
  const getIcon = () => {
    switch (note.type) {
      case 'recording':
        return <File size={16} className="text-primary-foreground" />;
      case 'upload':
        return <File size={16} className="text-primary-foreground" />;
      case 'text':
        return <File size={16} className="text-primary-foreground" />;
      default:
        return <File size={16} className="text-primary-foreground" />;
    }
  };

  const isPinned = note.pinned || variant === 'pinned';
  
  return (
    <Card 
      className={`relative overflow-hidden border border-border/50 transition-all duration-200 hover:border-primary/30 hover:shadow-md cursor-pointer group dark:hover:border-primary/50 ${
        isPinned ? 'bg-amber-50/50 dark:bg-amber-900/20' : 'bg-card'
      }`}
      onClick={() => onNoteClick(note.id)}
    >
      <div className="absolute top-2 right-2 z-10">
        <button
          className={`p-1 rounded-full transition-colors ${
            isPinned 
            ? 'text-amber-500 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-300' 
            : 'text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-400'
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onPinNote(note.id, !!note.pinned);
          }}
        >
          <Pin size={16} className={isPinned ? 'fill-current' : ''} />
        </button>
      </div>

      <CardHeader className="p-4 pb-2">
        <div className="flex items-center gap-2 mb-1">
          <div className="bg-primary text-primary-foreground p-1 rounded-md">
            {getIcon()}
          </div>
        </div>
        <CardTitle className="text-base font-medium line-clamp-1 text-foreground">{note.title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <p className="text-sm text-muted-foreground line-clamp-3 h-14">
          {extractTextSnippet(note.summary)}
        </p>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <CalendarDays size={12} />
          {formatDate(note.created_at)}
        </span>
        <span className="flex items-center gap-1">
          <Clock size={12} />
          {note.duration ? `${Math.round(note.duration / 60)}m` : 'N/A'}
        </span>
      </CardFooter>
    </Card>
  );
};

export default NoteCard;
