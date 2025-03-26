
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

// Whisper API recommended max size is 25MB, set our threshold to 23MB for safety
const MAX_DIRECT_PROCESS_SIZE = 23 * 1024 * 1024;

// For chunking strategy - we'll use a maximum of 2 chunks for files under 50MB
const MAX_FILE_SIZE_FOR_TWO_CHUNKS = 50 * 1024 * 1024;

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
    
    // Specific error handling for file size/format issues
    if (error.message && error.message.includes('non-2xx status code')) {
      throw new Error('File size or format error: The audio file may be too large or in an unsupported format. Please try with a smaller file (under 25MB) or convert to MP3.');
    }
    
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
    
    // Smart chunking strategy:
    // - For files between 23MB and 50MB, use 2 chunks
    // - For files over 50MB, limit to 2 chunks (this is a simplification; in a production app, 
    //   you might want to reject files over a certain size or use a more sophisticated strategy)
    let numChunks = 2; // Default to 2 chunks for large files
    
    console.log(`Smart chunking strategy: Using ${numChunks} chunks for file size ${(estimatedBytes / 1024 / 1024).toFixed(2)}MB`);
    
    // Call the convert-audio edge function with the smart chunking strategy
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
      
      // More descriptive error for edge function failures
      if (error.message && error.message.includes('non-2xx status code')) {
        throw new Error('Server processing failed: The audio file may be too large or in an unsupported format. Please try with a smaller file (under 25MB) or convert to a more efficient format like MP3.');
      }
      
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
    
    // Provide more helpful error messages for common issues
    if (error.message && error.message.includes('non-2xx status code')) {
      throw new Error('Server processing failed: The audio file may be too large or in an unsupported format. Please try with a smaller file (under 25MB) or convert to a more efficient format like MP3.');
    } else if (error.message && error.message.includes('Failed to fetch')) {
      throw new Error('Network error: Unable to reach the transcription service. Please check your internet connection and try again.');
    }
    
    throw error;
  }
};
