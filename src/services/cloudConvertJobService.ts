
import { supabase } from '@/integrations/supabase/client';

/**
 * Sets up a new conversion job with CloudConvert using direct URL
 */
export const setupCloudConvertJob = async (
  base64File: string,
  fileName: string,
  fileType: string
): Promise<{
  jobId: string;
  uploadUrl: string;
  uploadFormData: Record<string, string>;
  fileData: string;
}> => {
  console.log('Setting up CloudConvert job via direct URL...');
  
  const { data: jobData, error: setupError } = await supabase.functions.invoke('convert-audio', {
    body: {
      fileData: base64File,
      fileName: fileName,
      fileType: fileType
    }
  });

  if (setupError) {
    console.error('Error setting up CloudConvert job:', setupError);
    throw new Error(`Error setting up CloudConvert job: ${setupError.message || 'Unknown error'}`);
  }

  if (!jobData || !jobData.uploadUrl || !jobData.uploadFormData) {
    console.error('Invalid response from convert-audio service:', jobData);
    throw new Error('Invalid CloudConvert job setup received');
  }

  console.log('CloudConvert direct URL setup created:', {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl ? 'Valid' : 'Invalid',
  });

  return {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl,
    uploadFormData: jobData.uploadFormData,
    fileData: jobData.fileData
  };
};

/**
 * Checks the status of a conversion job
 * For direct URL approach, we poll a known download pattern
 */
export const checkCloudConvertJobStatus = async (
  jobId: string,
  pollTimeout: number = 60000
): Promise<string> => {
  const startTime = Date.now();
  let convertedFileUrl: string | null = null;
  
  // Direct download URL without parameters
  const directDownloadUrl = `https://s.cloudconvert.com/download/${jobId}`;
  console.log('Using direct download URL:', directDownloadUrl);
  
  while (!convertedFileUrl && Date.now() - startTime < pollTimeout) {
    try {
      // Check if the download URL is available
      const response = await fetch(directDownloadUrl, { method: 'HEAD' });
      
      if (response.ok) {
        console.log('Converted file is ready for download');
        convertedFileUrl = directDownloadUrl;
        break;
      } else if (response.status !== 404) {
        // If we get something other than a 404, there might be an error
        console.error('Unexpected status when checking file availability:', response.status);
      }
    } catch (error) {
      console.warn('Error checking download URL (will retry):', error);
    }
    
    // Wait before polling again
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  if (!convertedFileUrl) {
    throw new Error('Conversion timed out after 60 seconds');
  }
  
  return convertedFileUrl;
};
