
import { UserProfile } from '@/types/notes';
import { transcribeAudio } from './transcriptionService';
import { convertAudioFile } from './fileConversionService';
import { createNote } from './noteService';

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB limit for initial file upload

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
  statusCallback?: (message: string) => void
): Promise<{ transcription: string; summary: string; language: string; isRTL: boolean }> => {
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
      // Step 1: Convert the file to an optimized format using CloudConvert with signed URLs
      console.log('Converting file to optimized format for transcription');
      if (statusCallback) statusCallback('Converting file format...');
      
      const { processedBase64, processMimeType } = await convertAudioFile(file, statusCallback);
      
      console.log('File conversion completed successfully', {
        outputFormat: processMimeType,
        dataLength: processedBase64.length
      });
      
      if (statusCallback) statusCallback('Transcribing audio...');
      
      // Step 2: Transcribe the optimized audio using OpenAI Whisper API
      const transcriptionResult = await transcribeAudio(processedBase64, profile, processMimeType, file.type);
      
      if (statusCallback) statusCallback('Creating summary...');
      
      return transcriptionResult;
    } catch (error: any) {
      console.error('Error in file processing:', error);
      throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
    }
  } else {
    throw new Error(`Unsupported file type: ${file.type}. Please upload an audio or video file.`);
  }
};

export { createNote } from './noteService';
