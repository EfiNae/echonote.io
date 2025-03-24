
import { useParams } from 'react-router-dom';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';
import { useSharedNote } from '@/hooks/useSharedNote';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorMessage from '@/components/shared/ErrorMessage';
import SharedNoteContent from '@/components/shared/SharedNoteContent';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';

const SharedNote = () => {
  const { token } = useParams<{ token: string }>();
  const { note, loading, error, noteIsRTL, debugInfo } = useSharedNote(token);
  const { playAudio } = useAudioPlayer();
  const { toast } = useToast();

  // Enhanced debug logging
  useEffect(() => {
    console.log('[SHARE DEBUG] Page mount with token:', token);
    
    return () => {
      console.log('[SHARE DEBUG] Page unmount');
    };
  }, [token]);
  
  // Detailed state logging
  useEffect(() => {
    console.log('[SHARE DEBUG] Page render state:', { 
      token, 
      noteFound: !!note, 
      loading, 
      error,
      debugInfo
    });
    
    if (token && !loading && !note) {
      console.log('[SHARE DEBUG] Failed to fetch note with token:', token);
      console.log('[SHARE DEBUG] Debug info:', debugInfo);
    }
    
    if (note) {
      console.log('[SHARE DEBUG] Note loaded successfully:', {
        id: note.id,
        title: note.title,
        isRTL: noteIsRTL,
        hasAudio: !!note.audio_url
      });
    }
  }, [token, note, loading, error, debugInfo, noteIsRTL]);

  // Force lang attribute for proper language rendering
  const langAttribute = noteIsRTL ? 'he' : (note?.language || 'en');

  const handlePlayAudio = async () => {
    if (note?.audio_url) {
      try {
        console.log('[SHARE DEBUG] Playing audio from URL:', note.audio_url);
        await playAudio(note.audio_url);
      } catch (err) {
        console.error('[SHARE DEBUG] Error playing audio:', err);
        toast({
          title: "Audio playback error",
          description: "Could not play the audio recording.",
          variant: "destructive"
        });
      }
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading shared note..." subMessage="Please wait while we retrieve the note content" />;
  }

  if (error || !note) {
    // Always show debug info in development environment
    const isDevEnvironment = import.meta.env.DEV || process.env.NODE_ENV === 'development';
    
    return (
      <ErrorMessage 
        title="Shared Note Not Found" 
        message={error || 'This shared link is invalid or has expired'} 
        debugInfo={debugInfo}
        showDebug={isDevEnvironment}
      />
    );
  }

  return (
    <SharedNoteContent
      note={note}
      isRTL={noteIsRTL}
      langAttribute={langAttribute}
      onPlayAudio={handlePlayAudio}
    />
  );
};

export default SharedNote;
