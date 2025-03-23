
import { supabase } from '@/integrations/supabase/client';

/**
 * Sets up a new conversion job with CloudConvert using the signed URL approach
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
  exportTaskId: string;
}> => {
  console.log('Setting up CloudConvert job via signed URL approach...');
  console.log('File details:', {
    fileName: fileName,
    fileType: fileType,
    base64Length: base64File.length,
    estimatedSize: `${(base64File.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });
  
  try {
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

    if (!conversionData) {
      console.error('No data received from convert-audio service');
      throw new Error('No response data received from conversion service');
    }

    if (!conversionData.uploadUrl || !conversionData.uploadFormData || !conversionData.jobId || !conversionData.exportTaskId) {
      console.error('Invalid response from convert-audio service:', conversionData);
      throw new Error(`Invalid CloudConvert setup received: ${JSON.stringify(conversionData)}`);
    }

    console.log('CloudConvert job created successfully:', {
      jobId: conversionData.jobId,
      uploadUrl: conversionData.uploadUrl,
      hasFormData: !!conversionData.uploadFormData,
      formDataKeys: Object.keys(conversionData.uploadFormData || {}),
      hasFileData: !!conversionData.fileData,
      exportTaskId: conversionData.exportTaskId
    });

    return {
      jobId: conversionData.jobId,
      uploadUrl: conversionData.uploadUrl,
      uploadFormData: conversionData.uploadFormData,
      fileData: conversionData.fileData,
      exportTaskId: conversionData.exportTaskId
    };
  } catch (error: any) {
    console.error('Error in setupCloudConvertJob:', error);
    // If the error is from the Edge Function, provide additional context
    if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
      throw new Error('Failed to send a request to the Edge Function. This could be due to network connectivity issues or the Edge Function might be unavailable.');
    }
    throw error;
  }
};

/**
 * Checks if the converted file is ready for download
 */
export const checkCloudConvertJobStatus = async (
  jobId: string,
  exportTaskId: string,
  maxAttempts: number = 30,
  pollInterval: number = 2000
): Promise<string> => {
  console.log('Checking if converted file is ready:', { jobId, exportTaskId, maxAttempts, pollInterval });
  const startTime = Date.now();
  let attemptCount = 0;
  
  while (attemptCount < maxAttempts) {
    attemptCount++;
    console.log(`Attempt ${attemptCount}/${maxAttempts} to check if file is ready...`);
    
    try {
      // Check if the file is ready for download
      const { data: statusData, error: statusError } = await supabase.functions.invoke('check-job-status', {
        body: {
          jobId: jobId,
          exportTaskId: exportTaskId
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
      
      if (statusData?.fileReady && statusData?.downloadUrl) {
        console.log('File is ready for download at:', statusData.downloadUrl);
        console.log('Total time elapsed:', `${(Date.now() - startTime) / 1000}s`);
        return statusData.downloadUrl;
      }
      
      // Wait before next attempt
      console.log(`File not ready yet, waiting ${pollInterval}ms before next check...`);
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    } catch (error: any) {
      console.error(`Error in status check attempt ${attemptCount}:`, error);
      
      // If this is not the last attempt, continue to the next one
      if (attemptCount < maxAttempts) {
        console.log(`Continuing to next check attempt despite error: ${error.message}`);
        await new Promise(resolve => setTimeout(resolve, pollInterval));
        continue;
      }
      
      throw error;
    }
  }
  
  throw new Error(`File not ready after ${maxAttempts} attempts (${(maxAttempts * pollInterval) / 1000}s)`);
};
