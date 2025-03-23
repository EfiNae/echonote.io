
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
  console.log('File converted to base64 successfully:', {
    base64Length: base64File.length,
    estimatedSize: `${(base64File.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });
  
  try {
    console.log('Setting up CloudConvert job using signed URL approach...');
    // Setup CloudConvert job using signed URL approach
    const { signedUrl, fileData, uniqueId } = await setupCloudConvertJob(base64File, file.name, file.type);
    
    console.log('Submitting job using the signed URL:', {
      signedUrlLength: signedUrl.length,
      signedUrlPrefix: signedUrl.substring(0, 30) + '...',
      uniqueId: uniqueId,
      timestamp: new Date().toISOString()
    });
    
    // For CloudConvert convert endpoint, we need to redirect the user
    // and then monitor the job status separately
    console.log('Processing the job using the CloudConvert convert endpoint...');
    
    // Open the URL in a hidden iframe or new window
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = signedUrl;
    document.body.appendChild(iframe);
    
    // Wait a short time for the request to be initiated
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Clean up the iframe
    document.body.removeChild(iframe);
    
    console.log('Job submitted, checking status using job ID:', uniqueId);
    
    // Check if file is ready and get download URL
    // We'll use the tag (uniqueId) to find our job
    const convertedFileUrl = await checkCloudConvertJobStatus(uniqueId);
    
    console.log('Download URL received, downloading and processing the converted file...');
    // Download and process the converted file
    const processedBase64 = await downloadConvertedFile(convertedFileUrl);
    
    console.log('File conversion completed successfully:', {
      processedBase64Length: processedBase64.length,
      processMimeType: 'audio/mpeg',
      timestamp: new Date().toISOString()
    });
    
    return {
      processedBase64,
      processMimeType: 'audio/mpeg'  // Default to MP3 output format
    };
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    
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
