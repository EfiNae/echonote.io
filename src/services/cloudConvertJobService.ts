
import { supabase } from '@/integrations/supabase/client';

/**
 * Sets up a new conversion job with CloudConvert API
 */
export const setupCloudConvertJob = async (
  file: File
): Promise<{
  jobId: string;
  uploadUrl: string;
  uploadFormData: Record<string, string>;
}> => {
  console.log('Setting up CloudConvert job...', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });
  
  const { data: jobData, error: setupError } = await supabase.functions.invoke('convert-audio', {
    body: {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size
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

  console.log('CloudConvert job created:', {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl ? 'Valid' : 'Invalid',
  });

  return {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl,
    uploadFormData: jobData.uploadFormData
  };
};

/**
 * Checks the status of a conversion job
 */
export const checkCloudConvertJobStatus = async (
  jobId: string,
  pollTimeout: number = 60000
): Promise<string> => {
  const startTime = Date.now();
  let convertedFileUrl: string | null = null;
  
  while (!convertedFileUrl && Date.now() - startTime < pollTimeout) {
    // Poll job status
    const { data: statusData, error: statusError } = await supabase.functions.invoke('check-job-status', {
      body: {
        jobId: jobId
      }
    });
    
    if (statusError) {
      console.error('Error checking job status:', statusError);
      throw new Error(`Error checking job status: ${statusError.message}`);
    }
    
    if (statusData.status === 'finished' && statusData.exportUrl) {
      convertedFileUrl = statusData.exportUrl;
      break;
    } else if (statusData.status === 'error') {
      throw new Error(`File conversion failed: ${statusData.message || 'Unknown error'}`);
    }
    
    // Wait before polling again
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  if (!convertedFileUrl) {
    throw new Error('Conversion timed out after 60 seconds');
  }
  
  return convertedFileUrl;
};
