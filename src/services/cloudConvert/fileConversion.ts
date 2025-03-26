
import { supabase } from '@/integrations/supabase/client';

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
