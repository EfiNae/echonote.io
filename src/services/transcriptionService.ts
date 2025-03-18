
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
      const { data, error } = await supabase.functions.invoke(functionName, { body });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error(`Attempt ${attempt + 1} failed:`, error);
      lastError = error;
      
      // Only wait if we're going to retry
      if (attempt < maxRetries - 1) {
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
  // Call the edge function with just the audio data with retry mechanism
  const { data, error } = await callWithRetry('transcribe-audio', {
    audioData: processedBase64,
    fileType: processMimeType,
    originalMimeType: originalMimeType,
    estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    isChunked: false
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
