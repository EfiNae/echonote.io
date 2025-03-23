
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
  console.log('Setting up CloudConvert job via direct signed URL...');
  console.log('File details:', {
    fileName: fileName,
    fileType: fileType,
    base64Length: base64File.length,
    estimatedSize: `${(base64File.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });
  
  const startTime = Date.now();
  const { data: jobData, error: setupError } = await supabase.functions.invoke('convert-audio', {
    body: {
      fileData: base64File,
      fileName: fileName,
      fileType: fileType
    }
  });
  const endTime = Date.now();
  
  console.log('Supabase convert-audio function response received:', {
    responseTime: `${endTime - startTime}ms`,
    success: !setupError,
    error: setupError ? setupError.message : null,
    data: jobData ? {
      jobId: jobData.jobId,
      hasUploadUrl: !!jobData.uploadUrl,
      hasFormData: !!jobData.uploadFormData
    } : null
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
    uploadUrl: jobData.uploadUrl,
    hasFormData: !!jobData.uploadFormData,
    formDataKeys: Object.keys(jobData.uploadFormData || {}),
    hasFileData: !!jobData.fileData,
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
  pollTimeout: number = 120000 // Increased timeout to 2 minutes
): Promise<string> => {
  console.log('Checking CloudConvert job status:', { jobId, pollTimeout });
  const startTime = Date.now();
  let convertedFileUrl: string | null = null;
  let attemptCount = 0;
  
  // Direct download URL
  const directDownloadUrl = `https://s.cloudconvert.com/download/${jobId}`;
  console.log('Using direct download URL:', directDownloadUrl);
  
  while (!convertedFileUrl && Date.now() - startTime < pollTimeout) {
    attemptCount++;
    try {
      console.log(`Checking download availability (attempt ${attemptCount})...`);
      // Check if the download URL is available with more detailed logging
      const headStartTime = Date.now();
      const response = await fetch(directDownloadUrl, { 
        method: 'HEAD',
        headers: {
          'Cache-Control': 'no-cache'
        }
      });
      const headEndTime = Date.now();
      
      console.log('Status check response:', {
        status: response.status,
        statusText: response.statusText,
        responseTime: `${headEndTime - headStartTime}ms`,
        headers: Object.fromEntries([...response.headers.entries()]),
      });
      
      if (response.ok) {
        console.log('Converted file is ready for download');
        convertedFileUrl = directDownloadUrl;
        break;
      } else if (response.status !== 404) {
        // If we get something other than a 404, there might be an error
        console.error('Unexpected status when checking file availability:', response.status);
        console.error('Status text:', response.statusText);
      }
    } catch (error) {
      console.warn(`Error checking download URL (attempt ${attemptCount}, will retry):`, error);
    }
    
    // Wait before polling again with increased delay for later attempts
    const delayMs = Math.min(2000 + (attemptCount * 500), 10000); // Gradually increase delay, max 10s
    console.log(`Waiting ${delayMs}ms before next attempt...`);
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  
  const elapsedTime = Date.now() - startTime;
  console.log('Job status check completed:', {
    success: !!convertedFileUrl,
    attempts: attemptCount,
    elapsedTime: `${elapsedTime}ms`,
  });
  
  if (!convertedFileUrl) {
    throw new Error(`Conversion timed out after ${pollTimeout/1000} seconds and ${attemptCount} attempts. The file might be too large or CloudConvert might be experiencing issues.`);
  }
  
  return convertedFileUrl;
};
