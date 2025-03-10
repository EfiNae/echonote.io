
import { processAudioInChunks, extractAudioFromVideo } from '@/utils/audioProcessing';

/**
 * Handles conversion of different audio/video formats to a processable format
 */
export const prepareAudioForTranscription = async (file: File): Promise<{ base64Audio: string, fileType: string }> => {
  console.log('Preparing audio for transcription:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // First normalize the file type for consistent handling
  let normalizedType = file.type;
  
  // Handle all variations of MP3/MPEG types
  if (normalizedType === 'audio/mpeg' || 
      normalizedType === 'audio/x-mpeg' || 
      normalizedType.includes('mpeg')) {
    console.log('Normalizing MPEG file type to MP3 for consistent handling');
    normalizedType = 'audio/mp3';
  }
  
  console.log('Using normalized file type:', normalizedType);

  let audioBlob: Blob;
  
  // Extract audio locally for video files as a fallback
  // The edge function will handle the main conversion via CloudConvert
  if (file.type.startsWith('video/')) {
    console.log('Extracting audio from video file as fallback');
    try {
      audioBlob = await extractAudioFromVideo(file);
      console.log('Audio extraction complete', {
        extractedSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
        mimeType: audioBlob.type
      });
    } catch (err) {
      console.log('Local extraction failed, will rely on CloudConvert instead', err);
      // If local extraction fails, use the original file for CloudConvert
      audioBlob = file;
    }
  } else {
    audioBlob = file;
  }

  console.log('Processing audio file', {
    blobSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
    blobType: audioBlob.type,
    normalizedType
  });

  // Convert to base64 for sending to the edge function
  const base64Audio = await processAudioInChunks(audioBlob);

  console.log('Audio preparation complete', {
    base64Length: base64Audio.length,
    estimatedSize: `${(base64Audio.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    originalFileType: file.type,
    normalizedFileType: normalizedType
  });

  return {
    base64Audio,
    fileType: normalizedType
  };
};
