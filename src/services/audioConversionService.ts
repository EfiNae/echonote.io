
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

  let audioBlob: Blob;
  
  // We'll still do local extraction as a fallback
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

  console.log('Audio preparation complete', {
    base64Length: base64Audio.length,
    estimatedSize: `${(base64Audio.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    originalFileType: file.type
  });

  return {
    base64Audio,
    fileType: file.type
  };
};
