
import { Note } from '@/types/notes';
import NoteCard from './notes/NoteCard';
import { motion } from 'framer-motion';

interface PinnedNotesProps {
  notes: Note[];
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, pinned: boolean) => void;
}

const PinnedNotes = ({ notes, onNoteClick, onPinNote }: PinnedNotesProps) => {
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
    <div className="mb-8">
      <h2 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-4">
        Pinned Notes
      </h2>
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
            variant="pinned"
          />
        ))}
      </motion.div>
    </div>
  );
};

export default PinnedNotes;
