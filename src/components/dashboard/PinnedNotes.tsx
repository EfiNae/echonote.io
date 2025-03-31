
import { Note } from '@/types/notes';
import NoteCard from './notes/NoteCard';

interface PinnedNotesProps {
  notes: Note[];
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, pinned: boolean) => void;
}

const PinnedNotes = ({ notes, onNoteClick, onPinNote }: PinnedNotesProps) => {
  if (notes.length === 0) return null;

  return (
    <>
      <div className="flex items-center mb-4">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-amber-400 mr-2">
          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <h2 className="text-sm font-medium text-gray-600 dark:text-gray-300">Pinned Notes</h2>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        {notes.map(note => (
          <NoteCard
            key={note.id}
            note={note}
            onNoteClick={() => onNoteClick(note.id)}
            onPinNote={() => onPinNote(note.id, note.pinned)}
            variant="pinned"
          />
        ))}
      </div>
    </>
  );
};

export default PinnedNotes;
