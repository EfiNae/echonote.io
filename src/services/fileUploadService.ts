
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { extractAudioFromVideo, processAudioInChunks } from '@/utils/audioProcessing';

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  let audioBlob: Blob;
  
  // For videos, we'll still do local extraction as a fallback
  // but the edge function will handle the main conversion via CloudConvert
  if (file.type.startsWith('video/')) {
    console.log('Extracting audio from video file as fallback');
    try {
      audioBlob = await extractAudioFromVideo(file);
      console.log('Audio extraction complete', {
        extractedSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
        mimeType: audioBlob.type
      });
    } catch (err) {
      console.log('Local extraction failed, will rely on CloudConvert');
      audioBlob = file;
    }
  } else {
    audioBlob = file;
  }

  console.log('Processing audio file', {
    blobSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
    blobType: audioBlob.type
  });

  const base64Audio = await processAudioInChunks(audioBlob);

  console.log('Sending to transcription service', {
    base64Length: base64Audio.length,
    estimatedSize: `${(base64Audio.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    originalFileType: file.type
  });

  // Pass the original file type to the edge function for proper CloudConvert handling
  const { data, error } = await supabase.functions.invoke('transcribe-audio', {
    body: {
      audioData: base64Audio,
      fileType: file.type,
      userContext: {
        userType: profile.user_type,
        field: profile.field,
        topics: profile.topics || [],
        ai_preferences: profile.ai_preferences || {}
      }
    }
  });

  if (error) {
    console.error('Transcription service error:', error);
    throw error;
  }

  if (!data?.transcription || !data?.summary) {
    console.error('Invalid response from transcription service:', data);
    throw new Error('No transcription or summary received');
  }

  console.log('Transcription complete', {
    transcriptionLength: data.transcription.length,
    summaryLength: data.summary.length
  });

  return {
    transcription: data.transcription,
    summary: data.summary
  };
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
