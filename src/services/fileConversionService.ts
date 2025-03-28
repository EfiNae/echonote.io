
// This file acts as the main entry point for file conversion services
// and provides a clean interface for the rest of the application

import { convertAudioFile, uploadToCloudConvert } from './cloudConvert/fileConversion';
import { checkJobStatus, downloadConvertedFile } from './cloudConvert/jobStatus';
import { checkCloudConvertKey } from './cloudConvert/apiKeyService';
import { AudioConversionResult, FileUploadResult, JobStatusResult, DownloadResult } from './cloudConvert/types';

// Re-export all types and functions
export {
  // Types
  AudioConversionResult,
  FileUploadResult,
  JobStatusResult,
  DownloadResult,
  
  // Functions
  convertAudioFile,
  uploadToCloudConvert,
  checkJobStatus,
  downloadConvertedFile,
  checkCloudConvertKey
};

/**
 * Complete file processing pipeline from conversion to download
 * @param file The file to process
 * @returns A promise that resolves with the downloaded file
 */
export const processAudioFile = async (file: File): Promise<{
  success: boolean;
  convertedFile?: File;
  error?: string;
  jobErrorDetails?: Array<{operation: string, errors: string}>;
}> => {
  try {
    // Step 1: Convert the file
    const conversionResult = await convertAudioFile(file);
    
    if (!conversionResult.success) {
      return { 
        success: false, 
        error: conversionResult.error || 'File conversion failed' 
      };
    }
    
    // Step 2: Upload the file
    const uploadResult = await uploadToCloudConvert(
      file, 
      conversionResult.uploadUrl!, 
      conversionResult.uploadParameters || {}
    );
    
    if (!uploadResult.success) {
      return { 
        success: false, 
        error: uploadResult.error || 'File upload failed' 
      };
    }
    
    // Step 3: Poll for job completion
    const jobId = conversionResult.jobId!;
    let isComplete = false;
    let downloadUrl = '';
    let attempts = 0;
    let jobErrorDetails = null;
    
    while (!isComplete && attempts < 30) { // Timeout after 30 attempts
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds between checks
      
      const statusResult = await checkJobStatus(jobId);
      
      if (statusResult.error && statusResult.errorDetails) {
        return { 
          success: false, 
          error: 'Job processing error', 
          jobErrorDetails: statusResult.errorDetails 
        };
      }
      
      if (statusResult.success && statusResult.complete && statusResult.downloadUrl) {
        isComplete = true;
        downloadUrl = statusResult.downloadUrl;
        break;
      }
      
      attempts++;
    }
    
    if (!isComplete || !downloadUrl) {
      return { 
        success: false, 
        error: 'File conversion timed out after multiple attempts' 
      };
    }
    
    // Step 4: Download the converted file
    const fileName = `converted-${file.name.split('.')[0]}.mp3`;
    const downloadResult = await downloadConvertedFile(downloadUrl, fileName);
    
    if (!downloadResult.success || !downloadResult.file) {
      return { 
        success: false, 
        error: downloadResult.error || 'File download failed' 
      };
    }
    
    return {
      success: true,
      convertedFile: downloadResult.file
    };
    
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Unknown error in file processing'
    };
  }
};
