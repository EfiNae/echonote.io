
import { Note } from '@/types/notes';
import NoteCard from './notes/NoteCard';
import LoadingSpinner from '../shared/LoadingSpinner';

interface NotesListProps {
  notes: Note[];
  loading?: boolean;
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

  if (notes.length === 0) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="text-center">
          <p className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-2">No notes found</p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Create a new note or change your search query
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {notes.map(note => (
        <NoteCard
          key={note.id}
          note={note}
          onNoteClick={() => onNoteClick(note.id)}
          onPinNote={() => onPinNote(note.id, note.pinned)}
          variant="default"
        />
      ))}
    </div>
  );
};

export default NotesList;
