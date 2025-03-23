
import { supabase } from '@/integrations/supabase/client';

/**
 * Sets up a new conversion job with CloudConvert using direct URL base method
 */
export const setupCloudConvertJob = async (
  base64File: string,
  fileName: string,
  fileType: string
): Promise<{
  uploadUrl: string;
  uploadFormData: Record<string, string>;
  fileData: string;
  downloadUrl: string;
}> => {
  console.log('Setting up CloudConvert job via direct URL approach...');
  console.log('File details:', {
    fileName: fileName,
    fileType: fileType,
    base64Length: base64File.length,
    estimatedSize: `${(base64File.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });
  
  const startTime = Date.now();
  const { data: conversionData, error: setupError } = await supabase.functions.invoke('convert-audio', {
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
    dataReceived: !!conversionData
  });

  if (setupError) {
    console.error('Error setting up CloudConvert job:', setupError);
    throw new Error(`Error setting up CloudConvert job: ${setupError.message || 'Unknown error'}`);
  }

  if (!conversionData || !conversionData.uploadUrl || !conversionData.uploadFormData || !conversionData.downloadUrl) {
    console.error('Invalid response from convert-audio service:', conversionData);
    throw new Error('Invalid CloudConvert setup received');
  }

  console.log('CloudConvert setup created successfully:', {
    uploadUrl: conversionData.uploadUrl,
    hasFormData: !!conversionData.uploadFormData,
    formDataKeys: Object.keys(conversionData.uploadFormData || {}),
    hasFileData: !!conversionData.fileData,
    downloadUrl: conversionData.downloadUrl
  });

  return {
    uploadUrl: conversionData.uploadUrl,
    uploadFormData: conversionData.uploadFormData,
    fileData: conversionData.fileData,
    downloadUrl: conversionData.downloadUrl
  };
};

/**
 * Checks if the converted file is ready for download
 */
export const checkCloudConvertJobStatus = async (
  downloadUrl: string,
  maxAttempts: number = 30,
  pollInterval: number = 2000
): Promise<string> => {
  console.log('Checking if converted file is ready:', { downloadUrl, maxAttempts, pollInterval });
  const startTime = Date.now();
  let attemptCount = 0;
  
  while (attemptCount < maxAttempts) {
    attemptCount++;
    console.log(`Attempt ${attemptCount}/${maxAttempts} to check if file is ready...`);
    
    // Check if the file is ready for download
    const { data: statusData, error: statusError } = await supabase.functions.invoke('check-job-status', {
      body: {
        downloadUrl: downloadUrl
      }
    });
    
    console.log(`Status check response (attempt ${attemptCount}):`, {
      data: statusData,
      error: statusError ? statusError.message : null
    });
    
    if (statusError) {
      console.error('Error checking file status:', statusError);
      throw new Error(`Error checking file status: ${statusError.message || 'Unknown error'}`);
    }
    
    if (statusData?.fileReady) {
      console.log('File is ready for download at:', downloadUrl);
      console.log('Total time elapsed:', `${(Date.now() - startTime) / 1000}s`);
      return downloadUrl;
    }
    
    // Wait before next attempt
    console.log(`File not ready yet, waiting ${pollInterval}ms before next check...`);
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }
  
  throw new Error(`File not ready after ${maxAttempts} attempts (${(maxAttempts * pollInterval) / 1000}s)`);
};
