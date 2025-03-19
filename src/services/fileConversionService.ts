
/**
 * Converts an audio or video file to MP3 format using CloudConvert
 * @returns A Blob of the converted MP3 file
 */
export const convertAudioFile = async (
  file: File
): Promise<Blob> => {
  console.log('Processing audio file through CloudConvert:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  try {
    // Get a direct CloudConvert URL
    const { directUrl } = await setupCloudConvertJob(file);
    
    // Convert the file directly
    const convertedFileUrl = await monitorCloudConvertUrl(directUrl, file);
    
    // Download the converted file
    const response = await fetch(convertedFileUrl);
    if (!response.ok) {
      throw new Error('Failed to download converted file');
    }
    
    const convertedBlob = await response.blob();
    console.log('File converted successfully:', {
      processedSize: `${(convertedBlob.size / 1024 / 1024).toFixed(2)}MB`,
    });
    
    return convertedBlob;
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};

// Import necessary functions
import { setupCloudConvertJob, monitorCloudConvertUrl } from './cloudConvertJobService';

// Re-export base64 utilities for backward compatibility
export { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
export { blobToBase64 } from '@/utils/base64Utils';
