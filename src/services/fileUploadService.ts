
import { supabase } from '@/integrations/supabase/client';
import { UserProfile, SummaryLengthOption } from '@/types/notes';
import { extractAudioFromVideo, processAudioInChunks } from '@/utils/audioProcessing';

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
  summaryLength: SummaryLengthOption
): Promise<{ transcription: string; summary: string }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
    summaryLength: summaryLength.value
  });

  let audioBlob: Blob;
  
  if (file.type.startsWith('video/')) {
    console.log('Extracting audio from video file');
    audioBlob = await extractAudioFromVideo(file);
    console.log('Audio extraction complete', {
      extractedSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
      mimeType: audioBlob.type
    });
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
    estimatedSize: `${(base64Audio.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });

  const { data, error } = await supabase.functions.invoke('transcribe-audio', {
    body: {
      audioData: base64Audio,
      userContext: {
        userType: profile.user_type,
        field: profile.field,
        topics: profile.topics || [],
        ai_preferences: profile.ai_preferences || {},
        summaryLength: summaryLength.value,
        summaryInstruction: summaryLength.openaiInstruction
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
  fileType: string,
  summaryLength: string
) => {
  console.log('Creating note', {
    userId: profile.id,
    fileType,
    transcriptionLength: transcription.length,
    summaryLength: summary.length,
    summaryLengthOption: summaryLength
  });

  const { error } = await supabase
    .from('notes')
    .insert({
      title: `File Note ${new Date().toLocaleString()}`,
      content: transcription,
      summary: summary,
      type: 'audio' as const,
      user_id: profile.id,
      file_type: fileType,
      summary_length: summaryLength
    });

  if (error) {
    console.error('Error creating note:', error);
    throw error;
  }

  console.log('Note created successfully');
};

