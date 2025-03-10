
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

/**
 * Handles sending audio to the transcription edge function
 */
export const transcribeAudio = async (
  base64Audio: string,
  fileType: string,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string; conversionStatus?: string }> => {
  console.log('Sending to transcription service', {
    base64Length: base64Audio.length,
    fileType: fileType,
    estimatedSize: `${(base64Audio.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });

  const { data, error } = await supabase.functions.invoke('transcribe-audio', {
    body: {
      audioData: base64Audio,
      fileType: fileType,
      userContext: {
        userType: profile.user_type,
        field: profile.field,
        topics: profile.topics || [],
        ai_preferences: profile.ai_preferences || {}
      }
    }
  });

  if (error) {
    console.error('Transcription service error:', error);
    throw error;
  }

  if (!data?.transcription || !data?.summary) {
    console.error('Invalid response from transcription service:', data);
    throw new Error('No transcription or summary received');
  }

  console.log('Transcription complete', {
    transcriptionLength: data.transcription.length,
    summaryLength: data.summary.length,
    conversionStatus: data.conversionStatus || 'unknown'
  });

  return {
    transcription: data.transcription,
    summary: data.summary,
    conversionStatus: data.conversionStatus
  };
};
