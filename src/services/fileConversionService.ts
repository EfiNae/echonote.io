
import { supabase } from '@/integrations/supabase/client';

/**
 * Checks the CloudConvert API key configuration
 * @returns An object containing the check status and any errors
 */
export const checkCloudConvertKey = async (): Promise<{
  success: boolean;
  accountInfo?: any;
  error?: string;
  keyInfo?: any;
  statusCode?: number;
}> => {
  try {
    console.log('Checking CloudConvert API key configuration');
    
    const { data, error } = await supabase.functions.invoke('check-cloudconvert-key');
    
    if (error) {
      console.error('Error calling check-cloudconvert-key function:', error);
      return {
        success: false,
        error: `CloudConvert key check failed: ${error.message}`,
        statusCode: error.status
      };
    }
    
    if (!data.success) {
      console.error('CloudConvert key check returned error:', data.error);
      return {
        success: false,
        error: data.error,
        keyInfo: data.keyInfo,
        statusCode: data.statusCode
      };
    }
    
    console.log('CloudConvert API key validated successfully:', data);
    
    return {
      success: true,
      accountInfo: data.accountInfo
    };
  } catch (error: any) {
    console.error('Error checking CloudConvert key:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred during CloudConvert API key check'
    };
  }
};

/**
 * Converts a file using CloudConvert via Supabase Edge Functions
 * @param file The file to convert
 * @returns An object containing the conversion status and download URL
 */
export const convertAudioFile = async (file: File): Promise<{ 
  success: boolean; 
  jobId?: string; 
  uploadUrl?: string; 
  uploadParameters?: Record<string, string>;
  error?: string;
}> => {
  try {
    console.log('Starting file conversion process', {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
    });

    // Call the convert-audio edge function with client-side processing mode
    const { data, error } = await supabase.functions.invoke('convert-audio', {
      body: {
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        processingMode: 'client' // Use client-side direct upload
      }
    });

    if (error) {
      console.error('Error calling convert-audio function:', error);
      throw new Error(`Conversion service error: ${error.message}`);
    }

    if (!data || !data.success) {
      console.error('Conversion service returned error:', data?.error || 'Unknown error');
      throw new Error(data?.error || 'Unknown error from conversion service');
    }

    console.log('Conversion service response:', data);

    return {
      success: true,
      jobId: data.jobId,
      uploadUrl: data.uploadUrl,
      uploadParameters: data.uploadParameters
    };
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred during conversion'
    };
  }
};

/**
 * Uploads a file to CloudConvert using the provided upload URL and parameters
 * @param file The file to upload
 * @param uploadUrl The URL to upload the file to
 * @param uploadParameters The parameters to include in the upload
 * @returns An object containing the upload status
 */
export const uploadToCloudConvert = async (
  file: File,
  uploadUrl: string,
  uploadParameters: Record<string, string>
): Promise<{ success: boolean; error?: string }> => {
  try {
    console.log('Uploading file to CloudConvert', {
      fileName: file.name,
      fileSize: file.size,
      uploadUrl: uploadUrl.substring(0, 50) + '...' // Truncate for logging
    });

    // Create a FormData object
    const formData = new FormData();
    
    // Add all parameters
    for (const [key, value] of Object.entries(uploadParameters)) {
      formData.append(key, value);
    }
    
    // Add the file
    formData.append('file', file);
    
    // Upload the file
    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error uploading to CloudConvert:', errorText);
      throw new Error(`Upload failed: ${response.status} ${errorText}`);
    }

    console.log('File uploaded successfully to CloudConvert');
    return { success: true };
  } catch (error: any) {
    console.error('Error uploading to CloudConvert:', error);
    return {
      success: false,
      error: error.message || 'Unknown error during upload'
    };
  }
};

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
