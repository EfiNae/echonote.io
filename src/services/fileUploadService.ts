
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

    // Check file size before processing
    const fileSizeInMB = (audioBase64.length * 0.75) / (1024 * 1024);
    console.log(`Estimated file size: ${fileSizeInMB.toFixed(2)}MB`);
    
    // If the file is small enough for direct processing (under 8MB), send it directly
    if (fileSizeInMB < 8) {
      console.log('File is small enough for direct processing');
      
      // Call the transcription service with the base64 audio data
      console.log('Sending audio to transcribe-audio function...');
      
      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: audioBase64,
          fileType: 'audio/mpeg', 
          originalMimeType: audioFile.type,
          userContext: profile?.user_context || '',
          fileSize: audioFile.size
        }
      });
      
      if (error) {
        console.error('Error from transcribe-audio function:', error);
        throw error;
      }

      if (!data) {
        throw new Error('No data received from transcription service');
      }

      return processTranscriptionResult(data);
    } 
    // For larger files (8MB to 60MB), use the chunk-based processing approach
    else if (fileSizeInMB <= 60) { // CHANGE 3: Increased from 40MB to 60MB
      console.log('File is too large for direct processing, using chunked approach');
      
      // Call the process-audio function designed for larger files
      const { data, error } = await supabase.functions.invoke('process-audio', {
        body: {
          audioData: audioBase64,
          fileType: 'audio/mpeg',
          originalMimeType: audioFile.type,
          userContext: profile?.user_context || '',
          fileSize: audioFile.size
        }
      });
      
      if (error) {
        console.error('Error from process-audio function:', error);
        throw error;
      }

      if (!data) {
        throw new Error('No data received from transcription service');
      }

      return processTranscriptionResult(data);
    }
    // For files larger than 60MB, reject the upload
    else {
      throw new Error(`File is too large (${fileSizeInMB.toFixed(2)}MB). Maximum allowed size is 60MB.`); // CHANGE 3: Increased from 40MB to 60MB
    }
  } catch (error) {
    console.error('Error transcribing audio:', error);
    throw error;
  }
};

// Helper function to process the transcription result
const processTranscriptionResult = (data: any) => {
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
};
