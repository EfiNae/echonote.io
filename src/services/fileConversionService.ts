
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
    
    console.log('Creating CloudConvert job using signed URL');
    
    // First, create the job using the signed URL
    const jobResponse = await fetch(signedUrlData.signedUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (!jobResponse.ok) {
      const errorText = await jobResponse.text();
      console.error('CloudConvert job creation error:', errorText);
      throw new Error(`CloudConvert job creation failed: ${errorText}`);
    }
    
    // Parse the job response to get the upload URL
    const jobData = await jobResponse.json();
    
    console.log('CloudConvert job created:', jobData);
    
    // Find the upload task
    const uploadTask = jobData.data.tasks.find((task: any) => task.operation === 'import/upload');
    
    if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
      console.error('Upload task not found in response:', jobData);
      throw new Error('No upload URL received from CloudConvert');
    }
    
    // Extract the upload form data and URL
    const uploadUrl = uploadTask.result.form.url;
    const uploadFormData = new FormData();
    
    // Add the parameters from the result to the form
    Object.entries(uploadTask.result.form.parameters).forEach(([key, value]) => {
      uploadFormData.append(key, value as string);
    });
    
    // Add the file to the form data
    uploadFormData.append('file', file);
    
    console.log('Uploading file to CloudConvert');
    
    // Upload the file to CloudConvert
    const uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      body: uploadFormData
    });
    
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error('CloudConvert file upload error:', errorText);
      throw new Error(`CloudConvert file upload failed: ${errorText}`);
    }
    
    console.log('File uploaded to CloudConvert successfully. Waiting for conversion to complete...');
    
    // Poll for job completion
    const jobId = jobData.data.id;
    let conversionComplete = false;
    let maxAttempts = 30; // Maximum number of polling attempts
    let exportUrl = '';
    
    while (!conversionComplete && maxAttempts > 0) {
      // Wait for 2 seconds between polling attempts
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Check job status
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (!statusResponse.ok) {
        console.error('Error checking job status:', await statusResponse.text());
        throw new Error('Failed to check conversion status');
      }
      
      const statusData = await statusResponse.json();
      console.log('Job status:', statusData.data.status);
      
      // Check if all tasks are completed
      const allTasksCompleted = statusData.data.tasks.every((task: any) => 
        task.status === 'finished' || task.status === 'error'
      );
      
      if (allTasksCompleted) {
        conversionComplete = true;
        
        // Check for errors in any task
        const failedTask = statusData.data.tasks.find((task: any) => task.status === 'error');
        if (failedTask) {
          console.error('Task failed:', failedTask);
          throw new Error(`Conversion failed: ${failedTask.message || 'Unknown error'}`);
        }
        
        // Find the export task to get the download URL
        const exportTask = statusData.data.tasks.find((task: any) => task.operation === 'export/url');
        
        if (!exportTask || !exportTask.result || !exportTask.result.files || !exportTask.result.files[0]) {
          console.error('Export task not found or incomplete:', statusData);
          throw new Error('No download URL found in completed job');
        }
        
        exportUrl = exportTask.result.files[0].url;
        console.log('Conversion complete. Download URL:', exportUrl);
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
