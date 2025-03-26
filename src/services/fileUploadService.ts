
import { UserProfile } from '@/types/notes';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';

// Maximum file size allowed for upload (30MB)
export const MAX_FILE_SIZE = 30 * 1024 * 1024;

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string; language: string; isRTL: boolean }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File too large (${(file.size / 1024 / 1024).toFixed(2)}MB). Maximum allowed size is ${MAX_FILE_SIZE / 1024 / 1024}MB.`);
  }

  // Determine if we need to process the file
  const isAudioFile = file.type.startsWith('audio/');
  const isVideoFile = file.type.startsWith('video/');
  
  if (isAudioFile || isVideoFile) {
    try {
      // Convert the file to base64
      const fileReader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        fileReader.onload = () => {
          const base64 = fileReader.result as string;
          const base64Data = base64.split(',')[1];
          resolve(base64Data);
        };
        fileReader.onerror = (error) => {
          console.error('Error reading file:', error);
          reject(new Error('Failed to read file'));
        };
      });
      
      fileReader.readAsDataURL(file);
      const base64Data = await base64Promise;
      
      try {
        // Transcribe the audio using our transcription service which will handle chunking if needed
        return await transcribeAudio(base64Data, profile, file.type, file.type);
      } catch (transcriptionError: any) {
        console.error('Transcription error:', transcriptionError);
        
        if (transcriptionError.message.includes('non-2xx status code')) {
          throw new Error(`File processing failed: The audio file may be too large or in an unsupported format. Please try with a smaller file or convert it to MP3.`);
        }
        
        throw new Error(`Transcription failed: ${transcriptionError.message || 'Unknown error'}`);
      }
    } catch (error: any) {
      console.error('Error in file processing:', error);
      
      // Check if it's a specific error we can handle
      if (error.message && error.message.includes('Failed to send a request to the Edge Function')) {
        throw new Error(`File processing failed: The file may be too large for processing. Please try a smaller file (under 25MB) or convert to a more efficient format.`);
      }
      
      throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
    }
  } else {
    throw new Error(`Unsupported file type: ${file.type}. Please upload an audio or video file.`);
  }
};

export { createNote } from './noteService';
