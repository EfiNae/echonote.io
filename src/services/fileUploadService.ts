
import { UserProfile } from '@/types/notes';
import { convertAudioFile } from './fileConversionService';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB limit for initial file upload

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string; language?: string; isRTL: boolean }> => {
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
      
      // Create a custom event for chunked processing updates
      const createChunkUpdateEvent = (currentChunk: number, totalChunks: number) => {
        const updateEvent = new CustomEvent('chunked-processing-update', {
          detail: { currentChunk, totalChunks }
        });
        window.dispatchEvent(updateEvent);
      };
      
      // Check if the file might need chunked processing and add a listener
      if (processedBase64.length * 0.75 > 20 * 1024 * 1024) { // If close to 25MB limit
        // Set up interval to check for chunking status in localStorage
        const checkInterval = setInterval(() => {
          const chunkStatus = localStorage.getItem('chunkedProcessingStatus');
          if (chunkStatus) {
            try {
              const { currentChunk, totalChunks } = JSON.parse(chunkStatus);
              createChunkUpdateEvent(currentChunk, totalChunks);
            } catch (e) {
              console.error('Error parsing chunk status:', e);
            }
          }
        }, 1000);
        
        // Cleanup interval after transcription completes or fails
        setTimeout(() => clearInterval(checkInterval), 30 * 60 * 1000); // 30 min timeout
      }
      
      // Transcribe the compressed audio using OpenAI Whisper API
      const result = await transcribeAudio(processedBase64, profile, processMimeType, file.type);
      
      // Create the note in the database with language info
      await createNote(
        profile, 
        result.transcription, 
        result.summary, 
        file.type,
        result.language,
        result.isRTL
      );
      
      return result;
    } catch (error: any) {
      console.error('Error in file processing:', error);
      throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
    }
  } else {
    throw new Error(`Unsupported file type: ${file.type}. Please upload an audio or video file.`);
  }
};

export { createNote } from './noteService';
