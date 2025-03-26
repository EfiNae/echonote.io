
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

// Whisper API recommended max size is 25MB, set our threshold to 23MB for safety
const MAX_DIRECT_PROCESS_SIZE = 23 * 1024 * 1024;

// For chunks, we'll target approximately 20MB per chunk for optimal processing
const TARGET_CHUNK_SIZE = 20 * 1024 * 1024;

export const transcribeAudio = async (
  audioData: string,
  profile: UserProfile,
  mimeType: string = 'audio/mpeg',
  originalMimeType: string = 'audio/mpeg'
): Promise<{ transcription: string; summary: string; language: string; isRTL: boolean }> => {
  console.log('Sending to transcription service', {
    base64Length: audioData.length,
    estimatedSize: `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    mimeType: mimeType,
    timestamp: new Date().toISOString()
  });

  try {
    // Calculate estimated file size in bytes (base64 encoded data is ~4/3 the size of binary)
    const estimatedBytes = audioData.length * 0.75;

    // Check if file is too large and needs chunking
    if (estimatedBytes > MAX_DIRECT_PROCESS_SIZE) {
      console.log(`Audio file is large (${(estimatedBytes / 1024 / 1024).toFixed(2)}MB), processing with smart chunking`);
      return await processLargeAudioFile(audioData, profile, mimeType, originalMimeType);
    }

    // For smaller files, proceed with normal processing
    return await processSingleAudioFile(audioData, profile, mimeType, originalMimeType);
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};

const processSingleAudioFile = async (
  audioData: string,
  profile: UserProfile,
  mimeType: string,
  originalMimeType: string
): Promise<{ transcription: string; summary: string; language: string; isRTL: boolean }> => {
  // Call the transcription edge function
  const { data, error } = await supabase.functions.invoke('transcribe-audio', {
    body: {
      audioData: audioData,
      fileType: mimeType,
      originalMimeType: originalMimeType,
      estimatedSize: `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
      userContext: profile.user_context || '' 
    }
  });

  if (error) {
    console.error('Transcription service error:', error);
    throw error;
  }

  if (!data?.transcription) {
    console.error('Invalid response from transcription service:', data);
    throw new Error('No transcription received from service');
  }

  // Allow for missing summary in case of errors, but provide a fallback message
  if (!data?.summary) {
    console.warn('No summary received from service, creating a fallback message');
    data.summary = 'Summary generation failed. Please try again or manually review the transcription.';
  }

  console.log('Transcription complete', {
    transcriptionLength: data.transcription.length,
    summaryLength: data.summary.length,
    language: data.language || 'en',
    isRTL: data.isRTL || false,
    model: data.processingDetails?.model || 'gpt-4o-mini',
    timestamp: new Date().toISOString()
  });

  return {
    transcription: data.transcription,
    summary: data.summary,
    language: data.language || 'en',
    isRTL: data.isRTL || false
  };
};

const processLargeAudioFile = async (
  audioData: string,
  profile: UserProfile,
  mimeType: string,
  originalMimeType: string
): Promise<{ transcription: string; summary: string; language: string; isRTL: boolean }> => {
  console.log('Processing large audio file using smart chunking strategy');
  
  try {
    // Determine optimal number of chunks based on file size
    const estimatedBytes = audioData.length * 0.75;
    const numChunks = Math.min(Math.ceil(estimatedBytes / TARGET_CHUNK_SIZE), 2);
    
    // For files < 50MB, we'll use at most 2 chunks
    // For larger files, we might need more but we're limiting to 2 as per requirements
    
    console.log(`Smart chunking strategy: Splitting into ${numChunks} chunk(s)`);
    
    // Call the conversion edge function with the smart chunking strategy
    const { data, error } = await supabase.functions.invoke('convert-audio', {
      body: {
        audioData: audioData,
        fileType: mimeType,
        originalMimeType: originalMimeType,
        estimatedSize: `${(estimatedBytes / 1024 / 1024).toFixed(2)}MB`,
        userContext: profile.user_context || '',
        chunkingStrategy: {
          numChunks: numChunks
        }
      }
    });

    if (error) {
      console.error('Convert audio service error:', error);
      throw error;
    }

    if (!data?.transcription) {
      console.error('Invalid response from convert audio service:', data);
      throw new Error('No transcription received from service');
    }

    // Allow for missing summary in case of errors, but provide a fallback message
    if (!data?.summary) {
      console.warn('No summary received from service, creating a fallback message');
      data.summary = 'Summary generation failed for large file. Please try again or manually review the transcription.';
    }

    console.log('Large file transcription complete', {
      transcriptionLength: data.transcription.length,
      summaryLength: data.summary.length,
      language: data.language || 'en',
      isRTL: data.isRTL || false,
      timestamp: new Date().toISOString()
    });

    return {
      transcription: data.transcription,
      summary: data.summary,
      language: data.language || 'en',
      isRTL: data.isRTL || false
    };
  } catch (error: any) {
    console.error('Error in large file processing:', error);
    if (error.message && error.message.includes('non-2xx status code')) {
      throw new Error('Server processing failed: The audio file may be too large or in an unsupported format. Please try with a smaller file (under 25MB) or convert to a more efficient format like MP3.');
    }
    throw error;
  }
};
