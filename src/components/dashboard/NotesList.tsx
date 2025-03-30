
import { Note } from '@/types/notes';
import NoteCard from './notes/NoteCard';
import LoadingSpinner from '../shared/LoadingSpinner';

interface NotesListProps {
  notes: Note[];
  loading?: boolean; // Added loading prop
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, pinned: boolean) => void;
}

const NotesList = ({ notes, loading, onNoteClick, onPinNote }: NotesListProps) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {notes.map(note => (
        <NoteCard
          key={note.id}
          note={note}
          onNoteClick={onNoteClick}
          onPinNote={onPinNote}
          variant="default"
        />
      ))}
    </div>
  );
};

export default NotesList;
