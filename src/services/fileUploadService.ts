
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Convert file to base64
  const base64File = await fileToBase64(file);
  console.log('File converted to base64:', {
    base64Length: base64File.length,
    fileName: file.name,
    fileType: file.type
  });

  // Determine if we need to process the file
  const isAudioFile = file.type.startsWith('audio/');
  const isVideoFile = file.type.startsWith('video/');
  const isMp3File = file.type === 'audio/mp3' || file.type === 'audio/mpeg';
  
  let processedBase64: string;
  let processMimeType: string = file.type;
  
  if (isAudioFile || isVideoFile) {
    try {
      console.log('Processing file through convert-audio function...');
      
      // Just pass through the edge function
      const { data: conversionData, error: conversionError } = await supabase.functions.invoke('convert-audio', {
        body: {
          fileData: base64File,
          fileName: file.name,
          fileType: file.type
        }
      });

      if (conversionError) {
        console.error('Conversion service error:', conversionError);
        throw new Error(`Error calling conversion service: ${conversionError.message || 'Unknown error'}`);
      }

      if (!conversionData || !conversionData.convertedFile) {
        console.error('Invalid response from conversion service:', conversionData);
        throw new Error('No converted file received from service');
      }

      processedBase64 = conversionData.convertedFile;
      processMimeType = conversionData.mimeType || file.type;
      
      console.log('File processed through convert-audio:', {
        processedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
        mimeType: processMimeType
      });
    } catch (error: any) {
      console.error('Error in file processing:', error);
      throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
    }
  } else {
    throw new Error(`Unsupported file type: ${file.type}. Please upload an audio or video file.`);
  }

  console.log('Sending to transcription service', {
    base64Length: processedBase64.length,
    estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    mimeType: processMimeType
  });

  try {
    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: processedBase64,
        userContext: {
          userType: profile.user_type,
          field: profile.field,
          topics: profile.topics || [],
          ai_preferences: profile.ai_preferences || {}
        },
        fileType: processMimeType,
        originalMimeType: file.type,
        estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
      }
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
      summaryLength: data.summary.length
    });

    return {
      transcription: data.transcription,
      summary: data.summary
    };
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.onerror = (error) => {
      reject(error);
    };
    reader.readAsDataURL(file);
  });
};

export const createNote = async (
  profile: UserProfile,
  transcription: string,
  summary: string,
  fileType: string
): Promise<void> => {
  console.log('Creating note', {
    userId: profile.id,
    fileType,
    transcriptionLength: transcription.length,
    summaryLength: summary.length
  });

  try {
    const { error } = await supabase
      .from('notes')
      .insert({
        title: `Meeting Note ${new Date().toLocaleString()}`,
        content: transcription,
        summary: summary,
        type: 'audio' as const,
        user_id: profile.id,
        file_type: fileType
      });

    if (error) {
      console.error('Error creating note:', error);
      throw error;
    }

    console.log('Note created successfully');
  } catch (error) {
    console.error('Error in createNote:', error);
    throw error;
  }
};
