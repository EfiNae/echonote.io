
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

  try {
    // Validate inputs before sending
    if (!base64Audio || base64Audio.length < 100) {
      throw new Error('Invalid audio data: too short or empty');
    }

    if (!profile.user_type || !profile.field) {
      throw new Error('Profile missing required fields');
    }

    // Handle both audio/mp3 and audio/mpeg as MP3 format to prevent unnecessary conversion
    const normalizedFileType = fileType.includes('audio/mpeg') ? 'audio/mp3' : fileType;

    console.log('Invoking transcribe-audio function with context:', {
      userType: profile.user_type,
      field: profile.field,
      hasTopics: Boolean(profile.topics),
      originalFileType: fileType,
      normalizedFileType: normalizedFileType
    });

    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: base64Audio,
        fileType: normalizedFileType,
        originalMimeType: fileType,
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

    // Log detailed information about the response
    console.log('Transcription function response received', {
      hasData: !!data,
      hasTranscription: !!data?.transcription,
      hasSummary: !!data?.summary,
      conversionStatus: data?.conversionStatus || 'unknown',
      error: data?.error
    });

    // If there's an error message in the response data
    if (data?.error) {
      console.error('Error in function response:', data.error);
      throw new Error(`Transcription failed: ${data.error}`);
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
  } catch (error) {
    console.error('Transcription service error:', error);
    throw error;
  }
};
