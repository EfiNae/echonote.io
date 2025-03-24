
import { fileToBase64, base64ToBlob } from '@/utils/base64Utils';
import { supabase } from '@/integrations/supabase/client';

/**
 * Converts an audio or video file to MP3 format using CloudConvert via server-side processing
 */
export const convertAudioFile = async (
  file: File
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing audio file through CloudConvert (server-side):', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  try {
    // Step 1: Upload the file to Supabase Storage
    console.log('Uploading file to Supabase Storage bucket: temp_audio');
    
    // Generate a unique filename to avoid collisions
    const fileExtension = file.name.split('.').pop();
    const uniqueFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}.${fileExtension}`;
    const filePath = `uploads/${uniqueFileName}`;
    
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('temp_audio')
      .upload(filePath, file);
    
    if (uploadError) {
      console.error('Error uploading file to Supabase Storage:', uploadError);
      throw new Error(`Failed to upload file to storage: ${uploadError.message}`);
    }
    
    console.log('File uploaded successfully to Supabase Storage:', filePath);
    
    // Step 2: Call the convert-audio function with the storage file path
    console.log('Requesting server-side file conversion via convert-audio function');
    const { data: conversionData, error: conversionError } = await supabase.functions.invoke('convert-audio', {
      body: {
        filePath: filePath,
        fileName: file.name,
        fileType: file.type,
        processingMode: 'storage'  // Tell the function to use storage-based processing
      }
    });
    
    if (conversionError) {
      console.error('Error during server-side conversion:', conversionError);
      throw new Error(`Failed during server-side conversion: ${conversionError.message}`);
    }
    
    console.log('Received response from convert-audio function:', {
      success: conversionData?.success,
      hasData: Boolean(conversionData?.base64Data),
      dataLength: conversionData?.base64Data?.length
    });
    
    if (!conversionData) {
      console.error('Invalid response from convert-audio function:', conversionData);
      throw new Error('Empty response from convert-audio function');
    }
    
    if (!conversionData.base64Data) {
      console.error('No base64Data in response:', {
        keys: Object.keys(conversionData),
        error: conversionData.error,
        message: conversionData.message
      });
      throw new Error('Invalid response from convert-audio function - no base64Data received');
    }
    
    console.log('Conversion completed successfully:', {
      processedSize: `${(conversionData.base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
      success: conversionData.success,
      jobId: conversionData.jobId
    });
    
    return {
      processedBase64: conversionData.base64Data,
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
