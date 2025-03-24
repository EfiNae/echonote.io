
import { Note } from '@/types/notes';
import { useState, useEffect } from 'react';
import { isRTL } from '@/utils/textFormatting';
import NoteDialogHeader from './notes/NoteDialogHeader';
import SummaryDisplay from './notes/SummaryDisplay';
import TranscriptDisplay from './notes/TranscriptDisplay';
import { Card } from '@/components/ui/card';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [contentHeight, setContentHeight] = useState('90vh');
  const noteIsRTL = note.is_rtl || isRTL(note.title);
  
  useEffect(() => {
    if (isExpanded) {
      setContentHeight('100vh');
      document.body.style.overflow = 'hidden';
    } else {
      setContentHeight('90vh');
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isExpanded]);

  return (
    <div 
      className={`fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm transition-all duration-300 ${
        isExpanded ? 'p-0' : 'p-4'
      }`}
    >
      <div 
        className={`bg-gray-50 rounded-xl shadow-2xl w-full flex flex-col overflow-hidden transition-all duration-300 ${
          isExpanded 
            ? 'max-w-full h-screen rounded-none' 
            : 'max-w-4xl max-h-[90vh]'
        }`}
      >
        <NoteDialogHeader 
          title={note.title}
          isRTL={noteIsRTL}
          isExpanded={isExpanded}
          onPin={() => onPin(note.id, note.pinned)}
          onDelete={() => onDelete(note.id)}
          onToggleExpand={() => setIsExpanded(!isExpanded)}
          onClose={onClose}
        />
        
        <div className="flex-1 overflow-y-auto p-6">
          <div className={`flex mb-4 ${noteIsRTL ? 'justify-end' : 'justify-start'}`}>
            <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0">
              {note.created_at && new Date(note.created_at).toLocaleDateString()}
              {note.language && ` • ${note.language.toUpperCase()}`}
            </Card>
          </div>
          
          <SummaryDisplay 
            summary={note.summary} 
            isRTL={noteIsRTL} 
          />
          
          <TranscriptDisplay 
            content={note.content} 
            isRTL={noteIsRTL} 
          />
        </div>
      </div>
    </div>
  );
};

export default NoteDialog;
