
import { Note } from '@/types/notes';
import NoteCard from './notes/NoteCard';
import LoadingSpinner from '../shared/LoadingSpinner';
import CreateNoteButton from './CreateNoteButton';
import { motion } from 'framer-motion';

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

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
    >
      {notes.map(note => (
        <NoteCard
          key={note.id}
          note={note}
          onNoteClick={onNoteClick}
          onPinNote={onPinNote}
          variant="default"
        />
      ))}
    </motion.div>
  );
};

export default NotesList;
