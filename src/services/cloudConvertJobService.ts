
import { supabase } from '@/integrations/supabase/client';

/**
 * Sets up a new conversion job with CloudConvert using signed API requests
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
  jobInfo?: any;
}> => {
  console.log('Setting up CloudConvert job via proper signed API request...');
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
    dataReceived: !!jobData
  });

  if (setupError) {
    console.error('Error setting up CloudConvert job:', setupError);
    throw new Error(`Error setting up CloudConvert job: ${setupError.message || 'Unknown error'}`);
  }

  if (!jobData || !jobData.uploadUrl || !jobData.uploadFormData) {
    console.error('Invalid response from convert-audio service:', jobData);
    throw new Error('Invalid CloudConvert job setup received');
  }

  console.log('CloudConvert job setup created successfully:', {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl,
    hasFormData: !!jobData.uploadFormData,
    formDataKeys: Object.keys(jobData.uploadFormData || {}),
    hasFileData: !!jobData.fileData,
    hasJobInfo: !!jobData.jobInfo
  });

  return {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl,
    uploadFormData: jobData.uploadFormData,
    fileData: jobData.fileData,
    jobInfo: jobData.jobInfo
  };
};

/**
 * Checks the status of a conversion job
 */
export const checkCloudConvertJobStatus = async (
  jobId: string,
  pollTimeout: number = 120000 // 2 minutes timeout
): Promise<string> => {
  console.log('Checking CloudConvert job status:', { jobId, pollTimeout });
  const startTime = Date.now();
  let convertedFileUrl: string | null = null;
  let attemptCount = 0;
  
  // Call CloudConvert API directly to check the job status
  const { data: jobStatusData, error: jobStatusError } = await supabase.functions.invoke('check-job-status', {
    body: {
      jobId: jobId
    }
  });
  
  if (jobStatusError) {
    console.error('Error checking job status:', jobStatusError);
    throw new Error(`Error checking job status: ${jobStatusError.message || 'Unknown error'}`);
  }
  
  if (!jobStatusData || !jobStatusData.downloadUrl) {
    throw new Error('No download URL received from job status check');
  }
  
  console.log('Job status check successful:', {
    downloadUrl: jobStatusData.downloadUrl,
    elapsedTime: `${Date.now() - startTime}ms`,
  });
  
  return jobStatusData.downloadUrl;
};
