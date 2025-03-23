
import { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
import { setupCloudConvertJob } from './cloudConvertJobService';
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
    const { signedUrl, fileData } = await setupCloudConvertJob(base64File, file.name, file.type);
    
    console.log('CloudConvert job setup complete. Signed URL created:', {
      signedUrlLength: signedUrl.length,
      signedUrlPrefix: signedUrl.substring(0, 30) + '...',
      timestamp: new Date().toISOString()
    });
    
    // Verify signed URL is valid
    if (!signedUrl || signedUrl.length < 50) {
      throw new Error(`Invalid signed URL received: ${signedUrl ? 'Too short' : 'Empty'}`);
    }
    
    // In the direct signed URL approach, we need to fetch the resource directly
    console.log('Fetching converted file directly from CloudConvert...');
    
    // Add a timeout to the fetch request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout
    
    try {
      const response = await fetch(signedUrl, {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId); // Clear the timeout
      
      if (!response.ok) {
        console.error('Failed to fetch converted file:', {
          status: response.status,
          statusText: response.statusText
        });
        
        // Try to get more details from the response
        let errorDetails = '';
        try {
          errorDetails = await response.text();
        } catch (e) {
          errorDetails = 'Could not read error details';
        }
        
        throw new Error(`Failed to fetch converted file: HTTP ${response.status} ${response.statusText}. Details: ${errorDetails}`);
      }
      
      // The response should be the converted file
      const processedBase64 = await response.text();
      
      if (!processedBase64 || processedBase64.length < 100) {
        throw new Error('Received empty or invalid response from CloudConvert');
      }
      
      console.log('File conversion completed successfully:', {
        processedBase64Length: processedBase64.length,
        processMimeType: 'audio/mpeg',
        timestamp: new Date().toISOString()
      });
      
      return {
        processedBase64,
        processMimeType: 'audio/mpeg'  // Default to MP3 output format
      };
    } catch (fetchError) {
      clearTimeout(timeoutId); // Clear the timeout if it hasn't fired
      
      // Check if this was a timeout error
      if (fetchError.name === 'AbortError') {
        throw new Error('Request to CloudConvert timed out after 60 seconds. The service might be unavailable or overloaded.');
      }
      
      throw fetchError; // Re-throw other errors
    }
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
    if (errorMessage.includes('Failed to fetch')) {
      errorMessage = 'CloudConvert could not access the file. This may be due to network issues or the CloudConvert service being unavailable. Please try again in a few minutes.';
    } else if (errorMessage.includes('404')) {
      errorMessage = 'CloudConvert endpoint not found (404). Please verify the CloudConvert configuration.';
    } else if (errorMessage.includes('401') || errorMessage.includes('403')) {
      errorMessage = 'Authentication error with CloudConvert. Please verify your signing secret.';
    } else if (errorMessage.includes('timed out') || errorMessage.includes('not ready after')) {
      errorMessage = 'Conversion process timed out. The file may be too large or CloudConvert may be experiencing issues.';
    } else if (errorMessage.includes('upload failed')) {
      errorMessage = `File upload to CloudConvert failed: ${errorMessage}. Please check your network connection and try again.`;
    } else if (errorMessage.includes('Invalid signed URL')) {
      errorMessage = 'The system received an invalid URL from CloudConvert. This may be due to an issue with the CloudConvert configuration or service.';
    }
    
    throw new Error(`File conversion failed: ${errorMessage}`);
  }
};
