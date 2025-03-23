
import { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
import { setupCloudConvertJob, checkCloudConvertJobStatus } from './cloudConvertJobService';
import { uploadToCloudConvert, downloadConvertedFile } from './cloudConvertFileService';

/**
 * Converts an audio or video file to MP3 format using CloudConvert with proper API authentication
 */
export const convertAudioFile = async (
  file: File
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing audio file through CloudConvert properly authenticated API:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Convert file to base64
  console.log('Converting file to base64...');
  const base64File = await fileToBase64(file);
  console.log('File converted to base64 successfully');
  
  try {
    console.log('Setting up CloudConvert job...');
    // Setup CloudConvert job using properly signed API request
    const { jobId, uploadUrl, uploadFormData, fileData } = await setupCloudConvertJob(base64File, file.name, file.type);
    
    console.log('Creating file blob from base64...');
    // Create file blob from base64
    const fileBlob = base64ToBlob(fileData, file.type);
    
    console.log('Uploading to CloudConvert...');
    // Upload to CloudConvert
    await uploadToCloudConvert(uploadUrl, uploadFormData, fileBlob, file.name);
    
    console.log('Checking job status and waiting for download URL...');
    // Check job status and get download URL
    const convertedFileUrl = await checkCloudConvertJobStatus(jobId);
    
    console.log('Downloading and processing the converted file...');
    // Download and process the converted file
    const processedBase64 = await downloadConvertedFile(convertedFileUrl);
    
    console.log('File conversion completed successfully');
    return {
      processedBase64,
      processMimeType: 'audio/mpeg'  // Default to MP3 output format
    };
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    // Enhance error message with more context
    let errorMessage = error.message || 'Unknown error';
    
    // Check for common error scenarios and provide better error messages
    if (errorMessage.includes('404')) {
      errorMessage = 'CloudConvert endpoint not found (404). Please verify the CloudConvert API configuration.';
    } else if (errorMessage.includes('401') || errorMessage.includes('403')) {
      errorMessage = 'Authentication error with CloudConvert. Please verify your API key and signing secret.';
    } else if (errorMessage.includes('timed out')) {
      errorMessage = 'Conversion process timed out. The file may be too large or CloudConvert may be experiencing issues.';
    } else if (errorMessage.includes('upload failed')) {
      errorMessage = `File upload to CloudConvert failed: ${errorMessage}. Please check your network connection and try again.`;
    }
    
    throw new Error(`File conversion failed: ${errorMessage}`);
  }
};

// Re-export base64 utilities for backward compatibility
export { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
export { blobToBase64 } from '@/utils/base64Utils';
