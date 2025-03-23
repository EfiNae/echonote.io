
import { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
import { setupCloudConvertJob, checkCloudConvertJobStatus } from './cloudConvertJobService';
import { downloadConvertedFile } from './cloudConvertFileService';

/**
 * Converts an audio or video file to MP3 format using CloudConvert signed URL approach
 */
export const convertAudioFile = async (
  file: File
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing audio file through CloudConvert signed URL approach:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
    timestamp: new Date().toISOString() // Add timestamp to track when conversion starts
  });

  // Convert file to base64
  console.log('Converting file to base64...');
  const base64File = await fileToBase64(file);
  console.log('File converted to base64 successfully');
  
  try {
    console.log('Setting up CloudConvert job using signed URL approach...');
    // Setup CloudConvert job using signed URL approach
    const { signedUrl, fileData, uniqueId } = await setupCloudConvertJob(base64File, file.name, file.type);
    
    console.log('Submitting job using the signed URL...');
    // Submit the job using the signed URL
    const jobResponse = await fetch(signedUrl);
    
    if (!jobResponse.ok) {
      const errorText = await jobResponse.text();
      console.error('Failed to create job with signed URL:', errorText);
      throw new Error(`Failed to create CloudConvert job: ${jobResponse.status} ${jobResponse.statusText}. ${errorText}`);
    }
    
    const jobData = await jobResponse.json();
    console.log('Job created successfully:', jobData.data.id);
    
    console.log('Checking if converted file is ready and waiting for download URL...');
    // Check if file is ready and get download URL
    const convertedFileUrl = await checkCloudConvertJobStatus(jobData.data.id);
    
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
      errorMessage = 'CloudConvert endpoint not found (404). Please verify the CloudConvert configuration.';
    } else if (errorMessage.includes('401') || errorMessage.includes('403')) {
      errorMessage = 'Authentication error with CloudConvert. Please verify your signing secret.';
    } else if (errorMessage.includes('timed out') || errorMessage.includes('not ready after')) {
      errorMessage = 'Conversion process timed out. The file may be too large or CloudConvert may be experiencing issues.';
    } else if (errorMessage.includes('upload failed')) {
      errorMessage = `File upload to CloudConvert failed: ${errorMessage}. Please check your network connection and try again.`;
    } else if (errorMessage.includes('Failed to send a request')) {
      errorMessage = `${errorMessage} Please check your network connection and ensure the Supabase Edge Functions are deployed correctly.`;
    }
    
    throw new Error(`File conversion failed: ${errorMessage}`);
  }
};

// Re-export base64 utilities for backward compatibility
export { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
export { blobToBase64 } from '@/utils/base64Utils';
