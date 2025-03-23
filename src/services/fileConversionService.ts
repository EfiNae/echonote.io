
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
    
    console.log('Uploading file to CloudConvert using signed URL');
    
    // Create form data with the file
    const formData = new FormData();
    formData.append('file', file);
    
    // Upload the file directly to CloudConvert using the signed URL
    const uploadResponse = await fetch(signedUrlData.signedUrl, {
      method: 'POST',
      body: formData
    });
    
    if (!uploadResponse.ok) {
      let errorText = await uploadResponse.text();
      console.error('CloudConvert upload error:', errorText);
      throw new Error(`CloudConvert upload failed: ${errorText}`);
    }
    
    // Parse the response which contains the download URL
    const conversionResult = await uploadResponse.json();
    
    if (!conversionResult.data || !conversionResult.data.download_url) {
      console.error('Invalid response from CloudConvert:', conversionResult);
      throw new Error('No download URL received from CloudConvert');
    }
    
    // Download the converted file
    console.log('Downloading converted file from:', conversionResult.data.download_url);
    const downloadResponse = await fetch(conversionResult.data.download_url);
    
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
