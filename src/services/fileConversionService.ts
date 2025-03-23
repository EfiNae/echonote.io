
import { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
import { supabase } from '@/integrations/supabase/client';

/**
 * Converts an audio or video file to MP3 format using CloudConvert
 */
export const convertAudioFile = async (
  file: File
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing audio file through CloudConvert:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  try {
    // Get signed URL from the Edge Function
    const { data: signedUrlData, error: signedUrlError } = await supabase.functions.invoke('convert-audio', {
      body: {
        fileName: file.name,
        fileType: file.type
      }
    });
    
    if (signedUrlError) {
      console.error('Error getting signed URL:', signedUrlError);
      throw new Error(`Failed to get conversion URL: ${signedUrlError.message}`);
    }
    
    if (!signedUrlData || !signedUrlData.signedUrl) {
      throw new Error('Invalid response from convert-audio function');
    }
    
    console.log('Received signed URL for CloudConvert job');
    
    // Create a FormData object for the file upload
    const formData = new FormData();
    formData.append('file', file);
    
    console.log('Posting file to CloudConvert signed URL');
    
    // Post the file directly to the signed URL
    const jobResponse = await fetch(signedUrlData.signedUrl, {
      method: 'POST',
      body: formData
    });
    
    if (!jobResponse.ok) {
      const errorText = await jobResponse.text();
      console.error('CloudConvert job execution error:', errorText);
      throw new Error(`CloudConvert job execution failed: ${errorText}`);
    }
    
    // Parse the job response - for the /convert endpoint, this gives us the job ID directly
    const jobData = await jobResponse.json();
    
    console.log('CloudConvert job created successfully:', jobData);
    
    // Poll for job completion
    const jobId = jobData.id || jobData.data?.id; // Handle both response formats
    
    if (!jobId) {
      throw new Error('No job ID found in the CloudConvert response');
    }
    
    let conversionComplete = false;
    let maxAttempts = 30; // Maximum number of polling attempts
    let exportUrl = '';
    
    while (!conversionComplete && maxAttempts > 0) {
      // Wait for 2 seconds between polling attempts
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Check job status using our check-job-status edge function
      const { data: statusData, error: statusError } = await supabase.functions.invoke('check-job-status', {
        body: { jobId }
      });
      
      if (statusError) {
        console.error('Error checking job status:', statusError);
        throw new Error(`Failed to check conversion status: ${statusError.message}`);
      }
      
      console.log('Job status:', statusData.status);
      
      if (statusData.status === 'finished') {
        conversionComplete = true;
        exportUrl = statusData.exportUrl;
        console.log('Conversion complete. Download URL:', exportUrl);
      } else if (statusData.status === 'error') {
        throw new Error(`Conversion failed: ${statusData.message || 'Unknown error'}`);
      }
      
      maxAttempts--;
    }
    
    if (!conversionComplete) {
      throw new Error('Conversion timed out');
    }
    
    if (!exportUrl) {
      throw new Error('No download URL found after conversion');
    }
    
    // Download the converted file
    console.log('Downloading converted file');
    const downloadResponse = await fetch(exportUrl);
    
    if (!downloadResponse.ok) {
      throw new Error(`Failed to download converted file: ${downloadResponse.statusText}`);
    }
    
    // Get the file as blob and convert to base64
    const convertedBlob = await downloadResponse.blob();
    let base64Data = await fileToBase64(new File([convertedBlob], file.name, { type: 'audio/mpeg' }));
    
    // Remove data URL prefix if present
    if (base64Data.includes('base64,')) {
      base64Data = base64Data.split('base64,')[1];
    }
    
    console.log('File converted successfully:', {
      processedSize: `${(base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    });
    
    return {
      processedBase64: base64Data,
      processMimeType: 'audio/mpeg'  // Default to MP3 output format
    };
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};

// Re-export base64 utilities for backward compatibility
export { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
export { blobToBase64 } from '@/utils/base64Utils';
