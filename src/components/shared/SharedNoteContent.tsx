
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
      className="min-h-screen bg-background p-4 sm:p-6 lg:p-8"
      dir="auto" /* Use auto detection instead of forcing RTL/LTR */
      lang={langAttribute}
    >
      <div className="max-w-4xl mx-auto bg-card rounded-dialog shadow-card overflow-hidden border border-border">
        <div className="p-6 sm:p-8">
          <div className="mb-4 flex justify-between items-center">
            <Link to="/" className={`inline-flex items-center text-primary hover:text-primary-hover transition-colors duration-fast ${isRTL ? 'flex-row-reverse' : ''}`}>
              <ArrowLeft size={16} className={isRTL ? 'ml-2' : 'mr-2'} />
              <span>Return to Dashboard</span>
            </Link>

            <Badge
              variant="outline"
              className="bg-surface text-muted-foreground border-border flex items-center gap-1"
            >
              <Eye size={12} />
              <span>Read-Only View</span>
            </Badge>
          </div>

          <h1
            className={`font-display text-3xl font-bold text-foreground mb-4 ${isRTL ? 'text-right' : 'text-left'}`}
            dir="auto" /* Use auto detection for title as well */
            style={{ textAlign: isRTL ? 'right' : 'left' }}
          >
            {note.title}
          </h1>

          {note.audio_url && (
            <div className="mb-4">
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
