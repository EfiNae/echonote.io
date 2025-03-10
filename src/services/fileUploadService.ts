
import { UserProfile } from '@/types/notes';
import { prepareAudioForTranscription } from './audioConversionService';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';
import { MAX_FILE_SIZE } from '@/utils/fileValidation';

export { MAX_FILE_SIZE };

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string; conversionStatus?: string }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Prepare the audio file for transcription (convert to base64)
  const { base64Audio, fileType } = await prepareAudioForTranscription(file);
  
  // Send to transcription service
  return await transcribeAudio(base64Audio, fileType, profile);
};

// Re-export createNote for convenience
export { createNote };
