
import { supabase } from '@/integrations/supabase/client';

/**
 * Converts audio files to a format suitable for transcription
 * This service handles file conversion via CloudConvert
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
    if (file.size <= 25 * 1024 * 1024 && isAlreadyCompatibleFormat(file.type)) {
      console.log('File is already in a compatible format and under size limit, processing directly');
      return await processFileDirectly(file);
    } else {
      // For larger files or incompatible formats, we'll use server-side processing
      console.log('Using server-side processing for conversion');
      return await processFileServerSide(file);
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
const processFileServerSide = async (file: File): Promise<{ processedBase64: string; processMimeType: string }> => {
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
    const { error: uploadError } = await supabase
      .storage
      .from('temp_audio')
      .upload(`uploads/${uniqueFileName}`, file);
    
    if (uploadError) {
      console.error('Error uploading to temporary storage:', uploadError);
      throw new Error(`Failed to upload file: ${uploadError.message}`);
    }
    
    console.log('File uploaded to temporary storage, invoking convert-audio function');
    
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
