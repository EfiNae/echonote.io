
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

// Maximum number of retries for API calls
const MAX_RETRIES = 3;
// Delay between retries in milliseconds
const RETRY_DELAY = 3000;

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
    
    // If the file is small enough for direct processing (under 5MB), send it directly
    if (fileSizeInMB < 5) {
      console.log('File is small enough for direct processing');
      
      // Call the transcription service with the base64 audio data
      console.log('Sending audio to transcribe-audio function...');
      
      const { data, error } = await callWithRetry('transcribe-audio', {
        audioData: audioBase64,
        fileType: 'audio/mpeg', 
        originalMimeType: audioFile.type,
        userContext: profile?.user_context || '',
        fileSize: audioFile.size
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
    // For larger files (5MB to 100MB), use the chunk-based processing approach
    else if (fileSizeInMB <= 100) {
      console.log('File is too large for direct processing, using chunked approach via process-audio function');
      
      // Show message to user that this might take longer for large files
      if (fileSizeInMB > 20) {
        console.log('Large file detected. Processing will take longer than usual.');
      }
      
      // Call the process-audio function designed for larger files
      const { data, error } = await callWithRetry('process-audio', {
        audioData: audioBase64,
        fileType: 'audio/mpeg',
        originalMimeType: audioFile.type,
        userContext: profile?.user_context || '',
        fileSize: audioFile.size
      }, 0, true); // Set last parameter to true for large files
      
      if (error) {
        console.error('Error from process-audio function:', error);
        
        // More detailed error handling for large files
        if (error.message?.includes('Memory limit')) {
          throw new Error(`File is too complex to process (memory limit exceeded). Please try a smaller file or split your audio into multiple files.`);
        } else {
          throw error;
        }
      }

      if (!data) {
        throw new Error('No data received from transcription service');
      }

      return processTranscriptionResult(data);
    }
    // For files larger than 100MB, reject the upload
    else {
      throw new Error(`File is too large (${fileSizeInMB.toFixed(2)}MB). Maximum allowed size is 100MB.`);
    }
  } catch (error: any) {
    console.error('Error transcribing audio:', error);
    throw error;
  }
};

// Helper function to handle API calls with retries
const callWithRetry = async (functionName: string, payload: any, retryCount = 0, isLargeFile = false): Promise<any> => {
  try {
    console.log(`Calling ${functionName} function${retryCount > 0 ? ` (attempt ${retryCount + 1}/${MAX_RETRIES + 1})` : ''}`, {
      timestamp: new Date().toISOString(),
      isLargeFile
    });
    
    // For large files, use a longer timeout
    const timeout = isLargeFile ? 90000 : 60000; // 90 seconds for large files, 60 seconds otherwise
    
    // Create an AbortController to handle timeouts
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      const response = await supabase.functions.invoke(functionName, {
        body: payload
      });
      
      clearTimeout(timeoutId);
      return response;
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      // Check if this was a timeout error
      if (error.name === 'AbortError') {
        throw new Error('The operation timed out. This might be due to the file size being too large or server load. Please try again with a smaller file or try later.');
      }
      
      throw error;
    }
  } catch (error: any) {
    console.error(`Error from ${functionName} function (attempt ${retryCount + 1}):`, error);
    
    // More specific error handling for large files
    if (error.message?.includes('Memory limit') || error.message?.includes('memory exceeded')) {
      throw new Error('Server memory limit exceeded. Please try a smaller file or compress your audio before uploading.');
    }
    
    // If we haven't exceeded max retries, try again
    if (retryCount < MAX_RETRIES) {
      // Exponential backoff for retries
      const delayTime = RETRY_DELAY * Math.pow(2, retryCount);
      console.log(`Retrying in ${delayTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, delayTime));
      console.log(`Attempt ${retryCount + 2}/${MAX_RETRIES + 1} to process audio`);
      
      return callWithRetry(functionName, payload, retryCount + 1, isLargeFile);
    }
    
    // If we've exhausted retries, throw the error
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
