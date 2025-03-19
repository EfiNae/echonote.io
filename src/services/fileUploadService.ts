
import { UserProfile } from '@/types/notes';
import { convertAudioFile } from './fileConversionService';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';
import { shouldSplitAudio } from '@/utils/audioSplitter';
import { processLongAudio } from '@/services/segmentedAudioService';
import { blobToBase64 } from '@/utils/base64Utils';

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB limit for initial file upload
export const MAX_WHISPER_SIZE = 25 * 1024 * 1024; // 25MB Whisper API limit
export const MAX_AUDIO_DURATION = 14400; // 4 hours (14400 seconds) max for Whisper API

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

// Check audio duration
export const getAudioDuration = (file: File): Promise<number> => {
  return new Promise((resolve, reject) => {
    try {
      const audio = new Audio();
      const objectUrl = URL.createObjectURL(file);
      
      audio.addEventListener('loadedmetadata', () => {
        // Get duration in seconds
        const duration = audio.duration;
        URL.revokeObjectURL(objectUrl);
        resolve(duration);
      });
      
      audio.addEventListener('error', (err) => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error(`Error reading audio metadata: ${err.message || 'Unknown error'}`));
      });
      
      audio.src = objectUrl;
    } catch (error) {
      reject(new Error(`Failed to analyze audio file: ${error.message || 'Unknown error'}`));
    }
  });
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

  // Check audio duration
  try {
    const duration = await getAudioDuration(file);
    console.log(`Audio duration: ${duration.toFixed(2)} seconds (${(duration/60).toFixed(2)} minutes)`);
    
    if (duration > MAX_AUDIO_DURATION) {
      throw new Error(`Audio is too long (${(duration/60).toFixed(2)} minutes). Maximum allowed duration is ${MAX_AUDIO_DURATION/60} minutes. Please upload a shorter recording.`);
    }
    
    // Check if we need to use segmented processing
    if (shouldSplitAudio(duration)) {
      console.log(`Audio exceeds segment length. Will process in segments.`);
      return await processLongAudio(file, profile, duration, 
        (segment, total, message) => console.log(message));
    }
    
    if (duration > 3600) { // Warning for files over 1 hour
      console.warn(`Long audio detected (${(duration/60).toFixed(2)} minutes). Processing may take a while.`);
    }
  } catch (error: any) {
    console.error('Error checking audio duration:', error);
    // Continue even if we couldn't check duration - the API might still handle it
    console.log('Continuing without duration check');
  }

  // Determine if we need to process the file
  const isAudioFile = file.type.startsWith('audio/');
  const isVideoFile = file.type.startsWith('video/');
  
  if (isAudioFile || isVideoFile) {
    try {
      // Convert the file to compressed MP3 using CloudConvert
      const processedBlob = await convertAudioFile(file);
      
      // Calculate blob size after compression
      console.log(`File size after compression: ${(processedBlob.size / 1024 / 1024).toFixed(2)}MB`);
      
      // Check if still too large after compression
      if (processedBlob.size > MAX_WHISPER_SIZE) {
        throw new Error(`File is still too large after compression (${(processedBlob.size / 1024 / 1024).toFixed(2)}MB). Please upload a smaller file or record a shorter audio clip.`);
      }
      
      // Convert the blob to base64 for the transcription service
      const processedBase64 = await blobToBase64(processedBlob);
      
      // Transcribe the compressed audio using OpenAI Whisper API
      return await transcribeAudio(
        processedBase64.split(',')[1], // Remove the data URL prefix
        profile, 
        processedBlob.type, 
        file.type
      );
    } catch (error: any) {
      console.error('Error in file processing:', error);
      throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
    }
  } else {
    throw new Error(`Unsupported file type: ${file.type}. Please upload an audio or video file.`);
  }
};

export { createNote } from './noteService';
