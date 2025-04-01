
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { processAudioInChunks } from '@/utils/audioProcessing';

/**
 * Handles file transcription by sending audio data to the transcription service
 * @param audioFile The audio file to transcribe
 * @param profile The user profile
 * @returns Object containing transcription, summary, and other metadata
 */
export const handleFileTranscription = async (
  audioFile: File,
  profile: UserProfile
): Promise<{
  transcription: string;
  summary: string;
  title: string;
  language: string;
  isRTL: boolean;
}> {
  try {
    console.log('Converting audio blob to base64...', {
      audioSize: `${(audioFile.size / 1024 / 1024).toFixed(2)}MB`,
      audioType: audioFile.type
    });

    // Read the file and convert to base64
    const reader = new FileReader();
    const audioBase64 = await new Promise<string>((resolve, reject) => {
      reader.onloadend = () => {
        if (!reader.result) {
          reject(new Error('Failed to read audio file'));
          return;
        }
        // Extract the base64 part from data URL
        const base64 = reader.result.toString().split(',')[1];
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsDataURL(audioFile);
    });

    console.log('Audio converted to base64', {
      base64Length: audioBase64.length
    });

    // Call the transcription service with the base64 audio data
    console.log('Sending audio to transcribe-audio function...');
    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: audioBase64,
        fileType: 'audio/mpeg', // Always use MP3 format for transcription
        originalMimeType: audioFile.type,
        userContext: profile?.user_context || ''
      }
    });

    if (error) {
      console.error('Error from transcribe-audio function:', error);
      throw error;
    }

    if (!data?.transcription) {
      console.error('No transcription received from service:', data);
      throw new Error('Failed to transcribe audio');
    }

    return {
      transcription: data.transcription,
      summary: data.summary || 'Summary generation failed.',
      title: data.title || `Audio Note ${new Date().toLocaleString()}`,
      language: data.language || 'en',
      isRTL: data.isRTL || false
    };
  } catch (error) {
    console.error('Error transcribing audio:', error);
    throw error;
  }
};
