
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { splitAudioFile } from './audioSplittingService';

/**
 * Maximum recommended payload size for Supabase Edge Function
 */
const MAX_PAYLOAD_SIZE = 4 * 1024 * 1024; // 4MB for safety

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
        bodyLength: typeof body === 'string' ? body.length : JSON.stringify(body).length,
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
      
      // Log detailed information about the error
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      } else {
        console.error('Non-Error object thrown:', error);
      }
      
      // Only wait if we're going to retry
      if (attempt < maxRetries - 1) {
        const backoffDelay = delay * Math.pow(2, attempt);
        console.log(`Retrying in ${backoffDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, backoffDelay));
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

    // For any file over 4MB, use the chunked approach regardless of total size
    // This ensures we don't hit Supabase Edge Function payload limits
    if (processedBase64.length > MAX_PAYLOAD_SIZE) {
      console.log(`Audio data exceeds recommended payload size (${(processedBase64.length / 1024 / 1024).toFixed(2)}MB), using chunked approach`);
      return await transcribeLargeAudio(processedBase64, processMimeType, originalMimeType);
    }
    
    // For smaller files, use the standard transcription process
    return await transcribeSmallAudio(processedBase64, processMimeType, originalMimeType);
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Standard transcription process for files under payload size limit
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

  // Call the edge function with the audio data
  const { data, error } = await callWithRetry('transcribe-audio', {
    audioData: processedBase64,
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
 * Chunked transcription process for files over payload size limit with improved chunking
 */
const transcribeLargeAudio = async (
  processedBase64: string,
  processMimeType: string,
  originalMimeType: string
): Promise<{ transcription: string; summary: string; language?: string; isRTL: boolean }> => {
  // Calculate optimal chunk size based on the Edge Function's payload limit
  const OPTIMAL_CHUNK_SIZE = 3 * 1024 * 1024; // 3MB per chunk (for safety)
  
  // Split the audio into chunks
  console.log(`Splitting large audio file into smaller chunks for processing (${(processedBase64.length / 1024 / 1024).toFixed(2)}MB total)`);
  const chunks = await splitAudioFile(processedBase64, OPTIMAL_CHUNK_SIZE);
  
  console.log(`Processing large audio file in ${chunks.length} chunks`);
  
  let allTranscriptions: string[] = [];
  let detectedLanguage: string | undefined;
  let isRTL = false;
  
  // Process each chunk sequentially with timeout handling
  for (let i = 0; i < chunks.length; i++) {
    // Update localStorage for client-side progress tracking
    const progressData = {
      currentChunk: i + 1,
      totalChunks: chunks.length
    };
    
    localStorage.setItem('chunkedProcessingStatus', JSON.stringify(progressData));
    
    // Dispatch custom event for real-time updates
    const updateEvent = new CustomEvent('chunked-processing-update', {
      detail: progressData
    });
    window.dispatchEvent(updateEvent);
    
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
    }, 4, 3000); // 4 retries with exponential backoff starting at 3 seconds
    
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
  }, 4, 3000);
  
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
