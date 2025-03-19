
import { supabase } from '@/integrations/supabase/client';

/**
 * Sets up a new conversion job with CloudConvert API
 */
export const setupCloudConvertJob = async (
  file: File
): Promise<{
  directUrl: string;
}> => {
  console.log('Setting up CloudConvert direct URL...', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });
  
  const { data: responseData, error: setupError } = await supabase.functions.invoke('convert-audio', {
    body: {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size
    }
  });

  if (setupError) {
    console.error('Error setting up CloudConvert URL:', setupError);
    throw new Error(`Error setting up CloudConvert URL: ${setupError.message || 'Unknown error'}`);
  }

  if (!responseData || !responseData.directUrl) {
    console.error('Invalid response from convert-audio service:', responseData);
    throw new Error('Invalid CloudConvert URL received');
  }

  console.log('CloudConvert direct URL received:', responseData.directUrl);

  return {
    directUrl: responseData.directUrl
  };
};

/**
 * Monitors for completion of the CloudConvert job
 */
export const monitorCloudConvertUrl = async (
  directUrl: string,
  fileBlob: Blob
): Promise<string> => {
  try {
    console.log('Uploading file directly to CloudConvert');
    
    const formData = new FormData();
    formData.append('file', fileBlob);
    
    const response = await fetch(directUrl, {
      method: 'POST',
      body: formData
    });
    
    // CloudConvert will redirect to the result page
    if (response.redirected) {
      const convertedFileUrl = response.url;
      console.log('File converted, result URL:', convertedFileUrl);
      return convertedFileUrl;
    }
    
    // If no redirect, try to get the content as text
    const responseText = await response.text();
    console.log('CloudConvert response:', responseText);
    
    // Try to extract a download URL from the response if possible
    const urlMatch = responseText.match(/https:\/\/storage\.cloudconvert\.com\/[^"'\s]+/);
    if (urlMatch && urlMatch[0]) {
      console.log('Extracted download URL:', urlMatch[0]);
      return urlMatch[0];
    }
    
    throw new Error('Could not extract file URL from CloudConvert response');
  } catch (error) {
    console.error('Error during file conversion:', error);
    throw new Error(`File conversion failed: ${error.message}`);
  }
};

// Legacy polling function kept for backward compatibility
export const checkCloudConvertJobStatus = async (
  jobId: string,
  pollTimeout: number = 60000
): Promise<string> => {
  throw new Error('This method is no longer supported with direct URL uploads');
};
