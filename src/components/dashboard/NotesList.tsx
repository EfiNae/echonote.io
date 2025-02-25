
import { Note } from '@/types/notes';
import NoteCard from './notes/NoteCard';

interface NotesListProps {
  notes: Note[];
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, pinned: boolean) => void;
}

const NotesList = ({ notes, onNoteClick, onPinNote }: NotesListProps) => {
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
