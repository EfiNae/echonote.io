
import { Note } from '@/types/notes';
import { useState, useEffect } from 'react';
import { isRTL } from '@/utils/textFormatting';
import NoteDialogHeader from './notes/NoteDialogHeader';
import SummaryDisplay from './notes/SummaryDisplay';
import { Card } from '@/components/ui/card';
import { PlayCircle } from 'lucide-react';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [noteIsRTL, setNoteIsRTL] = useState(note.is_rtl || isRTL(note.title));
  const { playAudio } = useAudioPlayer();
  
  useEffect(() => {
    // Check RTL from title OR summary for more accurate detection
    const titleHasRTL = isRTL(note.title);
    const summaryHasRTL = isRTL(note.summary);
    const shouldBeRTL = note.is_rtl || titleHasRTL || summaryHasRTL;
    
    console.log('Note RTL detection:', {
      noteId: note.id,
      noteIsRTL: shouldBeRTL,
      titleHasRTL,
      summaryHasRTL,
      isRtlProp: note.is_rtl
    });
    
    setNoteIsRTL(shouldBeRTL);
    
    if (isExpanded) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isExpanded, note]);

  const handlePlayAudio = async () => {
    if (note.audio_url) {
      await playAudio(note.audio_url);
    }
  };

  return (
    <div 
      className={`fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm transition-all duration-300 ${
        isExpanded ? 'p-0' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-dialog-title"
      dir={noteIsRTL ? 'rtl' : 'ltr'}
    >
      <div 
        className={`bg-white rounded-xl shadow-2xl w-full flex flex-col transition-all duration-300 ${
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
        
        <div 
          className="flex-1 overflow-auto p-6"
          dir={noteIsRTL ? 'rtl' : 'ltr'}
        >
          <div className={`flex mb-6 ${noteIsRTL ? 'justify-end flex-row-reverse' : 'justify-start'}`}>
            <div className={`flex items-center ${noteIsRTL ? 'space-x-reverse space-x-3' : 'space-x-3'}`}>
              {note.audio_url && (
                <button 
                  onClick={handlePlayAudio}
                  className="flex items-center text-xs text-gray-700 bg-gray-100 rounded-full px-3 py-1 hover:bg-gray-200 transition-colors"
                >
                  <PlayCircle size={14} className={noteIsRTL ? 'ml-1.5' : 'mr-1.5'} />
                  <span>Play Recording</span>
                </button>
              )}
              <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0">
                {note.created_at && new Date(note.created_at).toLocaleDateString()}
                {/* We'll conditionally display the language based on RTL detection */}
                {note.language && !noteIsRTL && ` • ${note.language.toUpperCase()}`}
                {noteIsRTL && ` • HE`}
              </Card>
            </div>
          </div>
          
          <SummaryDisplay 
            summary={note.summary} 
            isRTL={noteIsRTL} 
          />
        </div>
      </div>
    </div>
  );
};

export default NoteDialog;
