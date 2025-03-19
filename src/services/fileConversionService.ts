
import { uploadToCloudConvert, downloadConvertedFile } from './cloudConvertFileService';
import { setupCloudConvertJob, checkCloudConvertJobStatus } from './cloudConvertJobService';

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
    // Setup CloudConvert job with file metadata (not sending base64 data)
    const { jobId, uploadUrl, uploadFormData } = await setupCloudConvertJob(file);
    
    // Upload file directly to CloudConvert
    await uploadToCloudConvert(uploadUrl, uploadFormData, file);
    
    // Check job status and get result URL
    const convertedFileUrl = await checkCloudConvertJobStatus(jobId);
    
    // Download the converted file as a blob
    return await downloadConvertedFile(convertedFileUrl);
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};

// Re-export base64 utilities for backward compatibility
export { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
export { blobToBase64 } from '@/utils/base64Utils';
