
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { extractAudioFromVideo, processAudioInChunks } from '@/utils/audioProcessing';

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string }> => {
  let audioBlob: Blob;
  
  if (file.type.startsWith('video/')) {
    console.log('Extracting audio from video file');
    audioBlob = await extractAudioFromVideo(file);
  } else {
    audioBlob = file;
  }

  console.log('Processing audio file, size:', audioBlob.size);
  const base64Audio = await processAudioInChunks(audioBlob);
  console.log('Audio processing complete, sending to transcription service');

  const { data, error } = await supabase.functions.invoke('transcribe-audio', {
    body: {
      audioData: base64Audio,
      userContext: {
        userType: profile.user_type,
        field: profile.field,
        topics: profile.topics || [],
        ai_preferences: profile.ai_preferences || {}
      }
    }
  });

  if (error) throw error;
  if (!data?.transcription || !data?.summary) {
    throw new Error('No transcription or summary received');
  }

  return {
    transcription: data.transcription,
    summary: data.summary
  };
};

export const createNote = async (
  profile: UserProfile,
  transcription: string,
  summary: string,
  fileType: string
) => {
  const { error } = await supabase
    .from('notes')
    .insert({
      title: `File Note ${new Date().toLocaleString()}`,
      content: transcription,
      summary: summary,
      type: 'audio' as const,
      user_id: profile.id,
      file_type: fileType
    });

  if (error) throw error;
};

