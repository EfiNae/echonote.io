
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const transcribeAudio = async (
  processedBase64: string,
  profile: UserProfile,
  processMimeType: string = 'audio/mpeg',
  originalMimeType: string = 'audio/mpeg'
): Promise<{ transcription: string; summary: string }> => {
  console.log('Sending to transcription service', {
    base64Length: processedBase64.length,
    estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    mimeType: processMimeType,
    timestamp: new Date().toISOString()
  });

  try {
    const userContext = {
      userType: profile.user_type,
      field: profile.field,
      topics: profile.topics,
      ai_preferences: profile.ai_preferences || {}
    };

    // Call the transcription edge function
    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: processedBase64,
        userContext,
        fileType: processMimeType,
        originalMimeType: originalMimeType,
        estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
      }
    });

    if (error) {
      console.error('Transcription service error:', error);
      throw error;
    }

    if (!data?.transcription || !data?.summary) {
      console.error('Invalid response from transcription service:', data);
      throw new Error('No transcription or summary received from service');
    }

    console.log('Transcription complete', {
      transcriptionLength: data.transcription.length,
      summaryLength: data.summary.length,
      timestamp: new Date().toISOString()
    });

    return {
      transcription: data.transcription,
      summary: data.summary
    };
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};
