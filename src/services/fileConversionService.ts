
import { supabase } from '@/integrations/supabase/client';

/**
 * Converts audio files to a format suitable for transcription
 * This version uses CloudConvert for server-side processing of larger files
 */
export const convertAudioFile = async (
  file: File
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing audio file:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  try {
    // For smaller files, we can process directly
    if (file.size <= 25 * 1024 * 1024) { // 25MB is OpenAI's Whisper API limit
      return await processFileDirectly(file);
    } else {
      // For larger files, we'll use CloudConvert processing
      return await processFileWithCloudConvert(file);
    }
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Process smaller files directly in the browser
 */
const processFileDirectly = async (file: File): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing file directly in browser');
  
  // Convert file to base64
  const base64Data = await fileToBase64(file);
  const base64Content = base64Data.split(',')[1];
  
  return {
    processedBase64: base64Content,
    processMimeType: file.type
  };
};

/**
 * Process larger files using CloudConvert
 */
const processFileWithCloudConvert = async (file: File): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing file with CloudConvert for large file');
  
  // Generate a unique ID for this file
  const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  const fileExtension = file.name.split('.').pop();
  const uniqueFileName = `${fileId}.${fileExtension}`;
  
  try {
    // Use Supabase storage as temporary storage
    const { error: uploadError } = await supabase
      .storage
      .from('temp_audio')
      .upload(`uploads/${uniqueFileName}`, file);
    
    if (uploadError) {
      console.error('Error uploading to temporary storage:', uploadError);
      throw new Error(`Failed to upload file: ${uploadError.message}`);
    }
    
    // Start the CloudConvert conversion process
    const { data: convertData, error: convertError } = await supabase.functions.invoke('convert-audio', {
      body: {
        filePath: `uploads/${uniqueFileName}`,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size
      }
    });
    
    if (convertError || !convertData || !convertData.jobId) {
      console.error('Error initiating CloudConvert process:', convertError || 'No valid response');
      throw new Error(`Failed to start conversion: ${convertError?.message || 'No valid response'}`);
    }
    
    // Poll for job completion
    let jobComplete = false;
    let attempts = 0;
    let convertedData = null;
    
    while (!jobComplete && attempts < 30) { // Wait up to 5 minutes (30 * 10 seconds)
      attempts++;
      
      // Wait for 10 seconds between checks
      await new Promise(resolve => setTimeout(resolve, 10000));
      
      // Check job status
      const { data: statusData, error: statusError } = await supabase.functions.invoke('check-job-status', {
        body: {
          jobId: convertData.jobId,
          originalPath: `uploads/${uniqueFileName}`
        }
      });
      
      if (statusError) {
        console.error('Error checking job status:', statusError);
        continue; // Try again rather than failing
      }
      
      console.log('Job status check:', statusData);
      
      if (statusData.status === 'finished') {
        jobComplete = true;
        convertedData = statusData;
      } else if (statusData.status === 'error') {
        throw new Error(`Conversion failed: ${statusData.message || 'Unknown error'}`);
      }
      
      // Give a progress update
      console.log(`Conversion progress: Attempt ${attempts} - Status: ${statusData.status}`);
    }
    
    if (!jobComplete || !convertedData) {
      throw new Error('Conversion timed out. Please try again.');
    }
    
    return {
      processedBase64: convertedData.base64Data,
      processMimeType: 'audio/mpeg' // CloudConvert always returns MP3
    };
    
  } catch (error: any) {
    console.error('CloudConvert processing error:', error);
    throw error;
  }
};

/**
 * Process larger files using Supabase Edge Function
 * This is a fallback method if CloudConvert is not available
 */
const processFileServerSide = async (file: File): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing file server-side for large file (fallback method)');
  
  // Generate a unique ID for this file
  const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  const fileExtension = file.name.split('.').pop();
  const uniqueFileName = `${fileId}.${fileExtension}`;
  
  try {
    // Use Supabase storage as temporary storage
    const { error: uploadError } = await supabase
      .storage
      .from('temp_audio')
      .upload(`uploads/${uniqueFileName}`, file);
    
    if (uploadError) {
      console.error('Error uploading to temporary storage:', uploadError);
      throw new Error(`Failed to upload file: ${uploadError.message}`);
    }
    
    // Call server-side processing function
    const { data, error } = await supabase.functions.invoke('process-audio', {
      body: {
        filePath: `uploads/${uniqueFileName}`,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size
      }
    });
    
    if (error || !data) {
      console.error('Error in server-side processing:', error || 'No data returned');
      throw new Error(`Server processing failed: ${error?.message || 'No data returned'}`);
    }
    
    return {
      processedBase64: data.base64Data,
      processMimeType: 'audio/mpeg' // Server always returns MP3
    };
  } catch (error: any) {
    console.error('Server-side processing error:', error);
    throw error;
  }
};

/**
 * Converts a file to a base64 string
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.onerror = (error) => {
      reject(error);
    };
    reader.readAsDataURL(file);
  });
};

/**
 * Converts a base64 string to a Blob
 */
export const base64ToBlob = (base64: string, type: string): Blob => {
  const byteCharacters = atob(base64.split(',')[1] || base64);
  const byteArrays = [];
  
  for (let offset = 0; offset < byteCharacters.length; offset += 512) {
    const slice = byteCharacters.slice(offset, offset + 512);
    
    const byteNumbers = new Array(slice.length);
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i);
    }
    
    const byteArray = new Uint8Array(byteNumbers);
    byteArrays.push(byteArray);
  }
  
  return new Blob(byteArrays, { type });
};

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.onerror = (error) => {
      reject(error);
    };
    reader.readAsDataURL(blob);
  });
};
