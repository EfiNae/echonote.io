import { supabase } from '@/integrations/supabase/client';

/**
 * Converts audio files to a format suitable for transcription
 * This service handles file conversion via CloudConvert
 */
export const convertAudioFile = async (
  file: File,
  statusCallback?: (message: string) => void
): Promise<{ processedBase64: string; processMimeType: string }> => {
  if (statusCallback) statusCallback('Preparing audio file conversion...');
  
  console.log('Processing audio file:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  try {
    // For smaller files, we can process directly
    if (file.size <= 10 * 1024 * 1024 && isAlreadyCompatibleFormat(file.type)) {
      console.log('File is already in a compatible format and under size limit, processing directly');
      if (statusCallback) statusCallback('Processing file directly...');
      return await processFileDirectly(file);
    } else {
      // For larger files or incompatible formats, we'll use server-side processing
      console.log('Using server-side processing for conversion');
      if (statusCallback) statusCallback('Uploading file to server for processing...');
      return await processFileServerSide(file, statusCallback);
    }
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Checks if the file is already in a compatible format for transcription
 */
const isAlreadyCompatibleFormat = (mimeType: string): boolean => {
  // List of formats that are already optimized or don't need conversion
  const compatibleFormats = [
    'audio/mpeg', // MP3
    'audio/mp3',
    'audio/mp4' // AAC
  ];
  
  return compatibleFormats.includes(mimeType);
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
 * Process files using server-side function, involving CloudConvert if needed
 */
const processFileServerSide = async (
  file: File,
  statusCallback?: (message: string) => void
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing file server-side for format conversion or large file');
  
  // Generate a unique ID for this file
  const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  const fileExtension = file.name.split('.').pop();
  const uniqueFileName = `${fileId}.${fileExtension}`;
  
  try {
    // Check if user is authenticated
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      throw new Error('User not authenticated. Please log in to upload files.');
    }

    // Use Supabase storage as temporary storage
    console.log('Uploading file to temporary storage');
    if (statusCallback) statusCallback('Uploading file to storage...');
    
    const { error: uploadError } = await supabase
      .storage
      .from('temp_audio')
      .upload(`uploads/${uniqueFileName}`, file);
    
    if (uploadError) {
      console.error('Error uploading to temporary storage:', uploadError);
      throw new Error(`Failed to upload file: ${uploadError.message}`);
    }
    
    console.log('File uploaded to temporary storage, invoking convert-audio function');
    if (statusCallback) statusCallback('Converting audio file format...');
    
    // Call server-side conversion function
    const { data, error } = await supabase.functions.invoke('convert-audio', {
      body: {
        filePath: `uploads/${uniqueFileName}`,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        processingMode: 'storage'  // Tell the function to process from storage
      }
    });
    
    if (error || !data) {
      console.error('Error in server-side conversion:', error || 'No data returned');
      throw new Error(`Server conversion failed: ${error?.message || 'No data returned'}`);
    }
    
    // If the server returned job ID instead of base64 data, we need to poll for completion
    if (data.jobId && !data.base64Data) {
      console.log('Server returned job ID, polling for completion:', data.jobId);
      if (statusCallback) statusCallback('Audio conversion in progress, please wait...');
      
      // Poll for job completion
      const convertedData = await pollJobStatus(data.jobId, statusCallback);
      
      if (!convertedData) {
        throw new Error('Could not retrieve converted file after multiple attempts');
      }
      
      return {
        processedBase64: convertedData,
        processMimeType: 'audio/mpeg' // Converted files are always MP3
      };
    }
    
    console.log('File conversion completed successfully', {
      dataSize: data.base64Data ? `${data.base64Data.length} chars` : 'unknown'
    });
    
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
 * Poll for job completion
 */
const pollJobStatus = async (
  jobId: string, 
  statusCallback?: (message: string) => void
): Promise<string | null> => {
  console.log('Polling for job completion:', jobId);
  
  const maxAttempts = 60; // 5 minutes (5s interval)
  let attempts = 0;
  
  while (attempts < maxAttempts) {
    attempts++;
    
    try {
      if (statusCallback) statusCallback(`Converting audio (attempt ${attempts})...`);
      
      const { data, error } = await supabase.functions.invoke('check-job-status', {
        body: { jobId }
      });
      
      if (error) {
        console.error('Error checking job status:', error);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds before retry
        continue;
      }
      
      console.log('Job status:', data?.status);
      
      if (data?.status === 'completed' && data?.downloadUrl) {
        // Download the converted file
        console.log('Job completed, downloading converted file');
        if (statusCallback) statusCallback('Downloading converted file...');
        
        const response = await fetch(data.downloadUrl);
        if (!response.ok) {
          throw new Error(`Failed to download converted file: ${response.status} ${response.statusText}`);
        }
        
        const fileBuffer = await response.arrayBuffer();
        const base64Data = btoa(
          new Uint8Array(fileBuffer)
            .reduce((data, byte) => data + String.fromCharCode(byte), '')
        );
        
        return base64Data;
      } else if (data?.status === 'failed' || data?.status === 'error') {
        throw new Error(`Job failed: ${data.error || 'Unknown error'}`);
      }
      
      // Wait 5 seconds before checking again
      await new Promise(resolve => setTimeout(resolve, 5000));
    } catch (error) {
      console.error('Error polling job status:', error);
      // Keep trying despite errors
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
  
  console.error('Max polling attempts reached without completion');
  return null;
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
