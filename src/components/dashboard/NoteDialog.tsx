
import { Note } from '@/types/notes';
import { useState, useEffect } from 'react';
import { isRTL } from '@/utils/textFormatting';
import NoteDialogHeader from './notes/NoteDialogHeader';
import SummaryDisplay from './notes/SummaryDisplay';
import { Card } from '@/components/ui/card';
import { PlayCircle } from 'lucide-react';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';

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
  const { toast } = useToast();
  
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

  const handleCopyContent = () => {
    const content = note.summary || '';
    navigator.clipboard.writeText(content).then(() => {
      toast({
        title: "Content copied",
        description: "Note content has been copied to clipboard",
      });
    }).catch(err => {
      console.error('Failed to copy content: ', err);
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Could not copy content to clipboard",
      });
    });
  };

  const handleShareNote = async () => {
    try {
      // Check if a share link already exists
      const { data: existingShare, error: fetchError } = await supabase
        .from('shared_notes')
        .select('share_token')
        .eq('note_id', note.id)
        .maybeSingle();

      if (fetchError) throw fetchError;

      let shareToken;
      
      if (existingShare) {
        shareToken = existingShare.share_token;
      } else {
        // Create a new share link - here's the fix: we don't need to specify share_token
        // as it has a default value in the database schema
        const { data: newShare, error: insertError } = await supabase
          .from('shared_notes')
          .insert({ 
            note_id: note.id,
            // We don't specify share_token as it has a default value of gen_random_uuid()
          })
          .select('share_token')
          .single();

        if (insertError) throw insertError;
        
        shareToken = newShare.share_token;
      }

      // Create the shareable URL
      const shareUrl = `${window.location.origin}/shared/${shareToken}`;
      
      // Copy the URL to clipboard
      await navigator.clipboard.writeText(shareUrl);
      
      toast({
        title: "Share link created",
        description: "Share link has been copied to clipboard",
      });
    } catch (error) {
      console.error('Failed to share note:', error);
      toast({
        variant: "destructive",
        title: "Share failed",
        description: "Could not create share link",
      });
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
          onPin={() => onPin(note.id, note.pinned)}
          onDelete={() => onDelete(note.id)}
          onToggleExpand={() => setIsExpanded(!isExpanded)}
          onClose={onClose}
          onCopy={handleCopyContent}
          onShare={handleShareNote}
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
