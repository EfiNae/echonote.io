
import { useState, useEffect } from 'react';
import { Note } from '@/types/notes';
import { isRTL } from '@/utils/textFormatting';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export function useNoteDialog(note: Note, onPin: (noteId: string, pinned: boolean) => void, onDelete: (noteId: string) => void) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [noteIsRTL, setNoteIsRTL] = useState(false);
  const { playAudio } = useAudioPlayer();
  const { toast } = useToast();
  
  useEffect(() => {
    // Enhanced RTL detection checks the summary content with higher priority than metadata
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
        // Generate a random UUID to use as share_token
        const randomUUID = crypto.randomUUID();
        
        // Create a new share link with an explicit share_token
        const { data: newShare, error: insertError } = await supabase
          .from('shared_notes')
          .insert({ 
            note_id: note.id,
            share_token: randomUUID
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

  const handleToggleExpand = () => setIsExpanded(!isExpanded);

  return {
    isExpanded,
    noteIsRTL,
    handlePlayAudio,
    handleCopyContent,
    handleShareNote,
    handleToggleExpand,
    langAttribute: noteIsRTL ? 'he' : (note.language || 'en')
  };
}
