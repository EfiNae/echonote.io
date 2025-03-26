
import { supabase } from '@/integrations/supabase/client';

/**
 * Checks the status of a CloudConvert job
 * @param jobId The ID of the job to check
 * @returns An object containing the job status and download URL if available
 */
export const checkJobStatus = async (jobId: string): Promise<{
  success: boolean;
  status?: string;
  complete?: boolean;
  downloadUrl?: string;
  error?: boolean;
  errorDetails?: Array<{operation: string, errors: string}>;
}> => {
  try {
    console.log('Checking job status', { jobId });

    // Call the check-job-status edge function
    const { data, error } = await supabase.functions.invoke('check-job-status', {
      body: { jobId }
    });

    if (error) {
      console.error('Error calling check-job-status function:', error);
      throw new Error(`Status check error: ${error.message}`);
    }

    console.log('Job status response:', {
      status: data.status,
      complete: data.complete,
      hasDownloadUrl: !!data.downloadUrl,
      error: data.error,
      hasErrorDetails: !!data.errorDetails && data.errorDetails.length > 0
    });

    return {
      success: true,
      status: data.status,
      complete: data.complete,
      downloadUrl: data.downloadUrl,
      error: data.error,
      errorDetails: data.errorDetails
    };
  } catch (error: any) {
    console.error('Error checking job status:', error);
    return {
      success: false,
      error: true
    };
  }
};

/**
 * Downloads a file from the provided URL
 * @param url The URL to download from
 * @param fileName The name to give the downloaded file
 * @returns An object containing the download status and file
 */
export const downloadConvertedFile = async (url: string, fileName: string = 'converted.mp3'): Promise<{
  success: boolean;
  file?: File;
  error?: string;
}> => {
  try {
    console.log('Downloading converted file', { url: url.substring(0, 50) + '...' });

    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Download failed: ${response.status}`);
    }
    
    const blob = await response.blob();
    const file = new File([blob], fileName, { type: 'audio/mpeg' });
    
    console.log('File downloaded successfully', {
      fileSize: file.size,
      fileType: file.type
    });
    
    return {
      success: true,
      file
    };
  } catch (error: any) {
    console.error('Error downloading file:', error);
    return {
      success: false,
      error: error.message || 'Unknown error during download'
    };
  }
};
