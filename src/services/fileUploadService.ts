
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

    // Validate base64 string - client-side validation to catch issues early
    try {
      const sampleSize = Math.min(1000, audioBase64.length);
      const sample = audioBase64.substring(0, sampleSize);
      atob(sample);
      console.log("Base64 validation passed on client side");
    } catch (e) {
      console.error("Invalid base64 data detected before sending:", e);
      throw new Error('The audio file could not be properly encoded. Please try a different file or format.');
    }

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
    // For larger files (8MB to 80MB), use the chunk-based processing approach
    else if (fileSizeInMB <= 80) { // Using 80MB as the maximum allowed size
      console.log('File is too large for direct processing, using chunked approach');
      
      // Call the process-audio function designed for larger files with retry logic
      let attempts = 0;
      const maxAttempts = 2;
      
      while (attempts < maxAttempts) {
        try {
          console.log(`Attempt ${attempts + 1}/${maxAttempts} to process audio`);
          
          // Add a timestamp to help correlate client requests with server logs
          const requestTimestamp = new Date().toISOString();
          console.log(`Request timestamp: ${requestTimestamp}`);
          
          const { data, error } = await supabase.functions.invoke('process-audio', {
            body: {
              audioData: audioBase64,
              fileType: 'audio/mpeg',
              originalMimeType: audioFile.type,
              userContext: profile?.user_context || '',
              fileSize: audioFile.size,
              clientTimestamp: requestTimestamp
            }
          });
          
          if (error) {
            console.error(`Error from process-audio function (attempt ${attempts + 1}):`, error);
            
            // Log more details about the error if available
            if (error.message && error.message.includes('JSON')) {
              console.error("Possible JSON parsing error in edge function response");
            }
            
            throw error;
          }

          if (!data) {
            throw new Error('No data received from transcription service');
          }

          return processTranscriptionResult(data);
        } catch (error: any) {
          console.error(`Error in attempt ${attempts + 1}:`, error);
          
          // Log additional details about the error
          if (error.response) {
            try {
              const errorBody = await error.response.text();
              console.error("Error response body:", errorBody);
            } catch (e) {
              console.error("Could not read error response body");
            }
          }
          
          attempts++;
          
          if (attempts < maxAttempts) {
            const backoffMs = 3000; // 3 second delay between retries
            console.log(`Retrying in ${backoffMs}ms...`);
            await new Promise(resolve => setTimeout(resolve, backoffMs));
          } else {
            // Enhanced error message based on error type
            if (error.message?.includes('too large') || error.message?.includes('payload_too_large')) {
              throw new Error(`The file is too large for our processing service. Please use a smaller file (under 60MB).`);
            } else if (error.message?.includes('timeout') || error.message?.includes('processing_timeout')) {
              throw new Error('The processing took too long and timed out. Please try with a smaller or shorter audio file.');
            } else if (error.message?.includes('memory') || error.message?.includes('insufficient_memory')) {
              throw new Error('The server ran out of memory while processing this file. Please try a smaller file or compress your audio.');
            } else {
              throw error; // Re-throw the last error if all attempts failed
            }
          }
        }
      }
      
      // This should never be reached due to the throw in the loop above
      throw new Error('Failed to process audio after multiple attempts');
    }
    // For files larger than 80MB, reject the upload
    else {
      throw new Error(`File is too large (${fileSizeInMB.toFixed(2)}MB). Maximum allowed size is 80MB.`);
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

  // Log processing details for diagnostics
  if (data.processingDetails) {
    console.log('Transcription processing details:', {
      transcriptionLength: data.processingDetails.transcriptionLength,
      summaryLength: data.processingDetails.summaryLength,
      chunksProcessed: data.processingDetails.chunksProcessed,
      chunksTotal: data.processingDetails.chunksTotal,
      coverage: data.processingDetails.chunksTotal 
        ? `${(data.processingDetails.chunksProcessed / data.processingDetails.chunksTotal * 100).toFixed(1)}%`
        : 'N/A'
    });
  }

  return {
    transcription: data.transcription,
    summary: data.summary || 'Summary generation failed.',
    title: data.title || `Audio Note ${new Date().toLocaleString()}`,
    language: data.language || 'en',
    isRTL: data.isRTL || false
  };
};
