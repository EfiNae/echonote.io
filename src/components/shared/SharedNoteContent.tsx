
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Note } from '@/types/notes';
import SummaryDisplay from '@/components/dashboard/notes/SummaryDisplay';
import NoteMetadata from '@/components/shared/NoteMetadata';

interface SharedNoteContentProps {
  note: Note;
  isRTL: boolean;
  langAttribute: string;
  onPlayAudio: () => void;
}

const SharedNoteContent: React.FC<SharedNoteContentProps> = ({
  note,
  isRTL,
  langAttribute,
  onPlayAudio
}) => {
  return (
    <div 
      className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8"
      dir={isRTL ? 'rtl' : 'ltr'}
      lang={langAttribute}
    >
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <Link to="/" className={`inline-flex items-center text-indigo-600 hover:text-indigo-800 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}>
              <ArrowLeft size={16} className={isRTL ? 'ml-2' : 'mr-2'} />
              <span>Return to Dashboard</span>
            </Link>
          </div>
          
          <h1 
            className={`text-2xl font-bold text-gray-800 mb-6 ${isRTL ? 'text-right' : 'text-left'}`}
            style={isRTL ? { direction: 'rtl', textAlign: 'right' } : {}}
          >
            {note.title}
          </h1>
          
          <div className="mb-6">
            <NoteMetadata 
              date={note.created_at && new Date(note.created_at).toLocaleDateString()}
              language={note.language}
              isRTL={isRTL}
              hasAudio={!!note.audio_url}
              onPlayAudio={onPlayAudio}
            />
          </div>
          
          <SummaryDisplay 
            summary={note.summary || ''} 
            isRTL={isRTL} 
          />
        </div>
      </div>
    </div>
  );
};

export default SharedNoteContent;
