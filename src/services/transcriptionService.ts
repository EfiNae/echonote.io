
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { splitAudioFile } from './audioSplittingService';

/**
 * Handle timeout retries for edge function calls
 */
const callWithRetry = async (
  functionName: string,
  body: any,
  maxRetries: number = 3,
  delay: number = 2000
): Promise<any> => {
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      console.log(`Calling ${functionName} (attempt ${attempt + 1}/${maxRetries})`, {
        bodySize: JSON.stringify(body).length,
        timestamp: new Date().toISOString()
      });
      
      const { data, error } = await supabase.functions.invoke(functionName, { 
        body,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (error) {
        console.error(`Edge function error on attempt ${attempt + 1}:`, error);
        throw error;
      }
      
      console.log(`${functionName} call successful on attempt ${attempt + 1}`);
      return { data, error: null };
    } catch (error) {
      console.error(`Attempt ${attempt + 1} failed:`, error);
      lastError = error;
      
      // Log detailed information about the error without using Error.cause
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
          // Removed the Error.cause property that's not supported
        });
      } else {
        console.error('Non-Error object thrown:', error);
      }
      
      // Only wait if we're going to retry
      if (attempt < maxRetries - 1) {
        console.log(`Retrying in ${delay * (attempt + 1)}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay * (attempt + 1)));
      }
    }
  }
  
  return { data: null, error: lastError };
};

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
    // Check if base64 data is valid before sending
    if (!processedBase64 || processedBase64.trim() === '') {
      throw new Error('Empty base64 data provided');
    }

    // Log the first and last few characters of the base64 string for debugging
    console.log('Base64 data check:', {
      firstChars: processedBase64.substring(0, 20) + '...',
      lastChars: '...' + processedBase64.substring(processedBase64.length - 20),
      isValidLength: processedBase64.length % 4 === 0
    });

    // Detect if the file is larger than 25MB (Whisper's limit)
    const MAX_WHISPER_SIZE = 25 * 1024 * 1024; // 25MB in bytes
    const audioSize = processedBase64.length * 0.75; // Convert base64 size to binary size
    
    if (audioSize > MAX_WHISPER_SIZE) {
      console.log(`Audio file is ${(audioSize / 1024 / 1024).toFixed(2)}MB, which exceeds Whisper's 25MB limit. Processing in chunks...`);
      return await transcribeLargeAudio(processedBase64, processMimeType, originalMimeType);
    }
    
    // For files under 25MB, use the standard transcription process
    return await transcribeSmallAudio(processedBase64, processMimeType, originalMimeType);
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Standard transcription process for files under 25MB
 */
const transcribeSmallAudio = async (
  processedBase64: string,
  processMimeType: string,
  originalMimeType: string
): Promise<{ transcription: string; summary: string; language?: string; isRTL: boolean }> => {
  // Validate base64 data before sending
  try {
    // Test decode a small sample to verify it's valid base64
    atob(processedBase64.substring(0, 100));
  } catch (e) {
    console.error('Invalid base64 data provided for transcription:', e);
    throw new Error('Invalid base64 encoding in audio data. Please ensure the file is properly encoded.');
  }

  // Split the data into smaller chunks for sending (to avoid payload size issues)
  const MAX_PAYLOAD_SIZE = 5 * 1024 * 1024; // 5MB max for API payload
  let audioData = processedBase64;
  
  if (processedBase64.length > MAX_PAYLOAD_SIZE) {
    console.log(`Base64 data exceeds recommended payload size (${(processedBase64.length / 1024 / 1024).toFixed(2)}MB), using chunked approach`);
    return await transcribeLargeAudio(processedBase64, processMimeType, originalMimeType);
  }

  // Call the edge function with just the audio data with retry mechanism
  const { data, error } = await callWithRetry('transcribe-audio', {
    audioData: audioData,
    fileType: processMimeType,
    originalMimeType: originalMimeType,
    estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    isChunked: false
  }, 3, 2000);

  if (error) {
    console.error('Transcription service error:', error);
    throw new Error(`Failed to send a request to the Edge Function: ${error.message || 'Unknown error'}`);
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
};

/**
 * Chunked transcription process for files over 25MB with improved error handling
 */
const transcribeLargeAudio = async (
  processedBase64: string,
  processMimeType: string,
  originalMimeType: string
): Promise<{ transcription: string; summary: string; language?: string; isRTL: boolean }> => {
  // Split the audio into chunks
  const MAX_CHUNK_SIZE = 24 * 1024 * 1024; // Slightly less than 25MB to be safe
  const chunks = await splitAudioFile(processedBase64, MAX_CHUNK_SIZE);
  
  console.log(`Processing large audio file in ${chunks.length} chunks`);
  
  let allTranscriptions: string[] = [];
  let detectedLanguage: string | undefined;
  let isRTL = false;
  
  // Process each chunk sequentially with timeout handling
  for (let i = 0; i < chunks.length; i++) {
    // Update localStorage for client-side progress tracking
    localStorage.setItem('chunkedProcessingStatus', JSON.stringify({
      currentChunk: i + 1,
      totalChunks: chunks.length
    }));
    
    console.log(`Processing chunk ${i + 1} of ${chunks.length}, size: ${(chunks[i].length * 0.75 / 1024 / 1024).toFixed(2)}MB`);
    
    const { data, error } = await callWithRetry('transcribe-audio', {
      audioData: chunks[i],
      fileType: processMimeType,
      originalMimeType: originalMimeType,
      estimatedSize: `${(chunks[i].length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
      isChunked: true,
      chunkInfo: {
        index: i,
        total: chunks.length
      }
    }, 3, 2000); // 3 retries with exponential backoff
    
    if (error) {
      console.error(`Error processing chunk ${i + 1}:`, error);
      throw error;
    }
    
    if (!data?.transcription) {
      console.error(`Invalid response for chunk ${i + 1}:`, data);
      throw new Error(`No transcription received for chunk ${i + 1}`);
    }
    
    allTranscriptions.push(data.transcription);
    
    // Use the first chunk's language detection for consistency
    if (i === 0 && data.language) {
      detectedLanguage = data.language;
      isRTL = !!data.isRTL;
    }
    
    console.log(`Completed chunk ${i + 1}, transcription length: ${data.transcription.length}`);
  }
  
  // Clean up localStorage
  localStorage.removeItem('chunkedProcessingStatus');
  
  // Combine all transcriptions with proper spacing
  const completeTranscription = allTranscriptions.join('\n\n');
  console.log(`Combined transcription complete, total length: ${completeTranscription.length}`);
  
  // Generate a summary for the complete transcription with retry
  const { data: summaryData, error: summaryError } = await callWithRetry('transcribe-audio', {
    transcriptionOnly: completeTranscription,
    detectedLanguage: detectedLanguage,
    isRTL: isRTL,
    generateSummaryOnly: true
  }, 3, 2000);
  
  if (summaryError) {
    console.error('Summary generation error:', summaryError);
    throw summaryError;
  }
  
  if (!summaryData?.summary) {
    console.error('Invalid response from summary service:', summaryData);
    throw new Error('No summary received from service');
  }
  
  console.log('Large file processing complete', {
    totalChunks: chunks.length,
    transcriptionLength: completeTranscription.length,
    summaryLength: summaryData.summary.length,
    language: detectedLanguage || 'unknown'
  });
  
  return {
    transcription: completeTranscription,
    summary: summaryData.summary,
    language: detectedLanguage,
    isRTL: isRTL
  };
};
