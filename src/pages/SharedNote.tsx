
import { useParams } from 'react-router-dom';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';
import { useSharedNote } from '@/hooks/useSharedNote';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorMessage from '@/components/shared/ErrorMessage';
import SharedNoteContent from '@/components/shared/SharedNoteContent';
import { useToast } from '@/hooks/use-toast';

const SharedNote = () => {
  const { token } = useParams<{ token: string }>();
  const { note, loading, error, noteIsRTL } = useSharedNote(token);
  const { playAudio } = useAudioPlayer();
  const { toast } = useToast();

  // Force lang attribute for proper language rendering
  const langAttribute = noteIsRTL ? 'he' : (note?.language || 'en');

  const handlePlayAudio = async () => {
    if (note?.audio_url) {
      try {
        await playAudio(note.audio_url);
      } catch (err) {
        console.error('Error playing audio:', err);
        toast({
          title: "Audio playback error",
          description: "Could not play the audio recording.",
          variant: "destructive"
        });
      }
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading shared note..." />;
  }

  if (error || !note) {
    return <ErrorMessage title="Shared Note Not Found" message={error || 'The shared note could not be loaded.'} />;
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
