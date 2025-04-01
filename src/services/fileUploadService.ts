
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

/**
 * Handles file transcription by sending audio data to the transcription service
 * @param audioFile The audio file to transcribe
 * @param profile The user profile
 * @returns Object containing transcription, summary, and other metadata
 */
export const handleFileTranscription = async (
  audioFile: File,
  profile: UserProfile
) => {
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
    
    // Check file size before sending - strict maximum for Edge Function payload
    if (audioBase64.length > 5.5 * 1024 * 1024) { // ~5.5MB base64 data
      throw new Error('Audio file is too large for direct processing. Maximum file size is 5MB.');
    }

    // Set up a timeout for the function call - increased to handle longer files
    const functionCallPromise = supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: audioBase64,
        fileType: 'audio/mpeg', // Always use MP3 format for transcription
        originalMimeType: audioFile.type,
        userContext: profile?.user_context || ''
      }
    });
    
    // Create a timeout promise - increased to 120 seconds for longer files
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Transcription request timed out. The server is taking too long to process this file.')), 120000); // 120 seconds timeout
    });
    
    // Race the function call against the timeout
    const { data, error } = await Promise.race([functionCallPromise, timeoutPromise]) as any;

    console.log('Received response from transcribe-audio function', {
      hasError: !!error,
      hasData: !!data,
      hasTranscription: data?.transcription ? true : false
    });

    if (error) {
      console.error('Error from transcribe-audio function:', error);
      if (error.message && error.message.includes('413')) {
        throw new Error('The file is too large for the transcription service. Maximum file size is 5MB.');
      }
      throw error;
    }

    if (!data) {
      throw new Error('No data received from transcription service');
    }

    if (!data.transcription) {
      console.error('No transcription received from service:', data);
      throw new Error('Failed to transcribe audio. The service returned an empty transcription.');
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
