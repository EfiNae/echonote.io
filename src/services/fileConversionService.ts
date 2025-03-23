
import { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
import { setupCloudConvertJob } from './cloudConvertJobService';
import { supabase } from '@/integrations/supabase/client';

/**
 * Converts an audio or video file to MP3 format using CloudConvert signed URL approach
 * with proxy handling to avoid CORS issues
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
    
    console.log('Converting using the signed URL:', {
      signedUrlLength: signedUrl.length,
      signedUrlPrefix: signedUrl.substring(0, 30) + '...',
      timestamp: new Date().toISOString()
    });
    
    // Instead of fetching directly, use the Supabase function as a proxy
    // to avoid CORS issues
    console.log('Fetching converted file through Supabase Edge Function proxy...');
    
    // Add retry logic for proxy requests
    const maxRetries = 2;
    let retryCount = 0;
    let proxyData = null;
    let proxyError = null;
    
    while (retryCount <= maxRetries) {
      try {
        console.log(`Proxy request attempt ${retryCount + 1} of ${maxRetries + 1}...`);
        
        const response = await supabase.functions.invoke('proxy-cloudconvert', {
          body: {
            signedUrl: signedUrl
          }
        });
        
        proxyData = response.data;
        proxyError = response.error;
        
        if (!proxyError) {
          break; // Success, exit retry loop
        }
        
        console.error(`Proxy attempt ${retryCount + 1} failed:`, proxyError);
        retryCount++;
        
        if (retryCount <= maxRetries) {
          // Wait before retry (exponential backoff: 2s, then 4s)
          const waitTime = Math.pow(2, retryCount) * 1000;
          console.log(`Waiting ${waitTime}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
        }
      } catch (err) {
        console.error(`Unexpected error in proxy attempt ${retryCount + 1}:`, err);
        proxyError = err;
        retryCount++;
        
        if (retryCount <= maxRetries) {
          const waitTime = Math.pow(2, retryCount) * 1000;
          await new Promise(resolve => setTimeout(resolve, waitTime));
        }
      }
    }
    
    if (proxyError) {
      throw new Error(`Failed to fetch converted file through proxy: ${proxyError.message || 'Unknown error'}`);
    }
    
    if (!proxyData || !proxyData.convertedFile) {
      throw new Error('Received empty response from proxy function');
    }
    
    const processedBase64 = proxyData.convertedFile;
    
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
    } else if (errorMessage.includes('Failed to fetch')) {
      errorMessage = 'The file conversion service is currently unavailable. This could be due to CORS restrictions or network issues. Please try again later or contact support.';
    } else if (errorMessage.includes('Failed to send a request')) {
      errorMessage = `${errorMessage} Please check your network connection and ensure the Supabase Edge Functions are deployed correctly.`;
    }
    
    throw new Error(`File conversion failed: ${errorMessage}`);
  }
};
