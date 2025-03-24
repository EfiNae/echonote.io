
import { Note } from '@/types/notes';
import { useState, useEffect } from 'react';
import { isRTL } from '@/utils/rtlDetection';
import NoteDialogHeader from './notes/NoteDialogHeader';
import SummaryDisplay from './notes/SummaryDisplay';
import { Card } from '@/components/ui/card';
import { PlayCircle } from 'lucide-react';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [noteIsRTL, setNoteIsRTL] = useState(false);
  const { playAudio } = useAudioPlayer();
  
  useEffect(() => {
    // Enhanced RTL detection checks the summary content with higher priority than metadata
    // This ensures RTL is applied correctly even if the metadata is wrong
    const summaryHasRTL = isRTL(note.summary);
    const titleHasRTL = isRTL(note.title);
    
    // If content has RTL characters, always prioritize content-based detection over metadata
    const shouldBeRTL = summaryHasRTL || titleHasRTL || note.is_rtl;
    
    console.log('Note RTL detection in NoteDialog:', {
      noteId: note.id,
      noteIsRTL: shouldBeRTL,
      titleHasRTL,
      summaryHasRTL,
      isRtlProp: note.is_rtl,
      summaryFirstChars: note.summary.substring(0, 30)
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

  const handleShare = async () => {
    try {
      // Check if the note already has a share link
      const { data: existingShares, error: fetchError } = await supabase
        .from('shared_notes')
        .select('id, share_token')
        .eq('note_id', note.id)
        .maybeSingle();
      
      if (fetchError) {
        console.error('Error checking for existing shares:', fetchError);
        throw fetchError;
      }
      
      let shareToken;
      
      if (existingShares) {
        // Use existing share token
        console.log('Using existing share token:', existingShares.share_token);
        shareToken = existingShares.share_token;
      } else {
        // Create a new share token
        shareToken = crypto.randomUUID();
        console.log('Creating new share token:', shareToken);
        
        // Insert new share record
        const { error: insertError } = await supabase
          .from('shared_notes')
          .insert({
            note_id: note.id,
            share_token: shareToken
          });
        
        if (insertError) {
          console.error('Error creating share token:', insertError);
          throw insertError;
        }
      }
      
      // Generate and copy the shareable link
      const shareableLink = `${window.location.origin}/shared/${shareToken}`;
      console.log('Generated shareable link:', shareableLink);
      
      await navigator.clipboard.writeText(shareableLink);
      
      toast.success("Shareable link copied to clipboard");
    } catch (error) {
      console.error('Error sharing note:', error);
      toast.error("Failed to create shareable link. Please try again.");
    }
  };

  // Force lang attribute for proper language rendering
  const langAttribute = noteIsRTL ? 'he' : (note.language || 'en');

  return (
    <div 
      className={`fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm transition-all duration-300 ${
        isExpanded ? 'p-0' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-dialog-title"
      dir={noteIsRTL ? 'rtl' : 'ltr'}
      lang={langAttribute}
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
          noteId={note.id}
          onPin={() => onPin(note.id, note.pinned)}
          onDelete={() => onDelete(note.id)}
          onShare={handleShare}
          onToggleExpand={() => setIsExpanded(!isExpanded)}
          onClose={onClose}
        />
        
        <div 
          className="flex-1 overflow-auto p-6"
          dir={noteIsRTL ? 'rtl' : 'ltr'}
          lang={langAttribute}
          style={noteIsRTL ? { direction: 'rtl', textAlign: 'right', unicodeBidi: 'plaintext' } : {}}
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
                {/* Always force HE language tag for RTL content */}
                {noteIsRTL ? ' • HE' : note.language && ` • ${note.language.toUpperCase()}`}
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
