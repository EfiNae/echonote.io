
import { UserProfile } from '@/types/notes';
import { convertAudioFile } from './fileConversionService';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB limit for initial file upload
export const MAX_WHISPER_SIZE = 25 * 1024 * 1024; // 25MB Whisper API limit

// Validate file before processing
const validateFile = (file: File): { valid: boolean; message?: string } => {
  // Check file size for initial upload
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      message: `Maximum file size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`
    };
  }

  // Check if it's an audio or video file
  const isAudioFile = file.type.startsWith('audio/');
  const isVideoFile = file.type.startsWith('video/');
  
  if (!isAudioFile && !isVideoFile) {
    return {
      valid: false,
      message: `Unsupported file type: ${file.type}. Please upload an audio or video file.`
    };
  }

  // Warn if file is large and might be problematic
  if (file.size > MAX_WHISPER_SIZE) {
    console.warn(`Large file detected (${Math.round(file.size / 1024 / 1024)}MB). Will attempt compression before sending to Whisper API.`);
  }

  return { valid: true };
};

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string; language?: string; isRTL: boolean }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Validate file before processing
  const validation = validateFile(file);
  if (!validation.valid) {
    throw new Error(validation.message);
  }

  // Determine if we need to process the file
  const isAudioFile = file.type.startsWith('audio/');
  const isVideoFile = file.type.startsWith('video/');
  
  if (isAudioFile || isVideoFile) {
    try {
      // Convert the file to compressed MP3 using CloudConvert
      const { processedBase64, processMimeType } = await convertAudioFile(file);
      
      // Calculate base64 size after compression
      const processedSize = processedBase64.length * 0.75; // Approximate actual size in bytes
      console.log(`File size after compression: ${(processedSize / 1024 / 1024).toFixed(2)}MB`);
      
      // Check if still too large after compression
      if (processedSize > MAX_WHISPER_SIZE) {
        throw new Error(`File is still too large after compression (${(processedSize / 1024 / 1024).toFixed(2)}MB). Please upload a smaller file or record a shorter audio clip.`);
      }
      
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
