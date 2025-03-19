
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const transcribeAudio = async (
  processedBase64: string,
  profile: UserProfile,
  processMimeType: string = 'audio/mpeg',
  originalMimeType: string = 'audio/mpeg'
): Promise<{ transcription: string; summary: string; language?: string; isRTL: boolean }> => {
  console.log('Sending to transcription service', {
    base64Length: processedBase64.length,
    estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    mimeType: processMimeType,
    timestamp: new Date().toISOString()
  });

  try {
    // Call the edge function with just the audio data
    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: processedBase64,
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
      language: data.language || 'unknown',
      isRTL: !!data.isRTL,
      timestamp: new Date().toISOString()
    });

    return {
      transcription: data.transcription,
      summary: data.summary,
      language: data.language,
      isRTL: !!data.isRTL
    };
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};
