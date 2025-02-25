
import { Note } from '@/types/notes';
import { MoreVertical } from 'lucide-react';
import { formatDate } from '@/lib/utils';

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
        <h2 className="text-sm font-medium text-gray-600">Pinned Notes</h2>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        {notes.map(note => (
          <div 
            key={note.id} 
            className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden h-64 flex flex-col border border-gray-100"
            onClick={() => onNoteClick(note.id)}
          >
            <div className="p-5 flex-1 flex flex-col h-full">
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-semibold text-gray-900 line-clamp-2 text-lg">{note.title}</h3>
                <button 
                  className="text-gray-400 hover:text-gray-600 flex-shrink-0 p-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPinNote(note.id, note.pinned);
                  }}
                >
                  <MoreVertical size={16} />
                </button>
              </div>
              
              <p className="text-xs text-gray-500 mb-3">
                {formatDate(note.created_at)}
              </p>
              
              <p className="text-sm text-gray-700 line-clamp-4 flex-1">{note.summary}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default PinnedNotes;
