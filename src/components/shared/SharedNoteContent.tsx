
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye } from 'lucide-react';
import { Note } from '@/types/notes';
import SummaryDisplay from '@/components/dashboard/notes/SummaryDisplay';
import NoteMetadata from '@/components/shared/NoteMetadata';
import { Badge } from '@/components/ui/badge';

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
      className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6 lg:p-8"
      dir="auto" /* Use auto detection instead of forcing RTL/LTR */
      lang={langAttribute}
    >
      <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="mb-3 flex justify-between items-center">
            <Link to="/" className={`inline-flex items-center text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}>
              <ArrowLeft size={16} className={isRTL ? 'ml-2' : 'mr-2'} />
              <span>Return to Dashboard</span>
            </Link>
            
            <Badge 
              variant="outline" 
              className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 flex items-center gap-1"
            >
              <Eye size={12} />
              <span>Read-Only View</span>
            </Badge>
          </div>
          
          <h1 
            className={`text-3xl font-bold text-gray-800 dark:text-gray-100 mb-3 ${isRTL ? 'text-right' : 'text-left'}`}
            dir="auto" /* Use auto detection for title as well */
            style={{ textAlign: isRTL ? 'right' : 'left' }}
          >
            {note.title}
          </h1>
          
          {note.audio_url && (
            <div className="mb-3">
              <NoteMetadata 
                date={note.created_at ? new Date(note.created_at).toLocaleDateString() : 'Unknown date'}
                language={note.language}
                isRTL={isRTL}
                hasAudio={!!note.audio_url}
                onPlayAudio={onPlayAudio}
              />
            </div>
          )}
          
          <SummaryDisplay 
            summary={note.summary || ''} 
            isRTL={isRTL} 
            showHeader={false}
          />
        </div>
      </div>
    </div>
  );
};

export default SharedNoteContent;
