
import { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
import { setupCloudConvertJob, checkCloudConvertJobStatus } from './cloudConvertJobService';
import { uploadToCloudConvert, downloadConvertedFile } from './cloudConvertFileService';

/**
 * Converts an audio or video file to MP3 format using CloudConvert with direct URL
 */
export const convertAudioFile = async (
  file: File
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing audio file through CloudConvert direct URL:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Convert file to base64
  const base64File = await fileToBase64(file);
  
  try {
    // Setup CloudConvert job using direct URL approach
    const { jobId, uploadUrl, uploadFormData, fileData } = await setupCloudConvertJob(base64File, file.name, file.type);
    
    // Create file blob from base64
    const fileBlob = base64ToBlob(fileData, file.type);
    
    // Upload to CloudConvert direct URL
    await uploadToCloudConvert(uploadUrl, uploadFormData, fileBlob, file.name);
    
    // Check job status and get download URL (direct approach)
    const convertedFileUrl = await checkCloudConvertJobStatus(jobId);
    
    // Download and process the converted file
    const processedBase64 = await downloadConvertedFile(convertedFileUrl);
    
    return {
      processedBase64,
      processMimeType: 'audio/mpeg'  // Default to MP3 output format
    };
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};

// Re-export base64 utilities for backward compatibility
export { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
export { blobToBase64 } from '@/utils/base64Utils';
