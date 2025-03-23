
import { UserProfile } from '@/types/notes';
import { convertAudioFile } from './fileConversionService';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB limit for initial file upload

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Determine if we need to process the file
  const isAudioFile = file.type.startsWith('audio/');
  const isVideoFile = file.type.startsWith('video/');
  
  if (isAudioFile || isVideoFile) {
    try {
      // Convert the file to compressed MP3 using CloudConvert
      const { processedBase64, processMimeType } = await convertAudioFile(file);
      
      // Transcribe the compressed audio using OpenAI Whisper API
      return await transcribeAudio(processedBase64, profile, processMimeType, file.type);
    } catch (error: any) {
      console.error('Error in file processing:', error);
      throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
    }
  } else {
    throw new Error(`Unsupported file type: ${file.type}. Please upload an audio or video file.`);
  }
};

export { createNote } from './noteService';
export { convertAudioFile } from './fileConversionService';
export { transcribeAudio } from './transcriptionService';
