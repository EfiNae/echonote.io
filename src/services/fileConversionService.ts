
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
    console.log('Requesting signed URL from convert-audio function');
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
      console.error('Invalid response from convert-audio function:', signedUrlData);
      throw new Error('Invalid response from convert-audio function');
    }
    
    console.log('Received signed URL for CloudConvert');
    console.log('Signed URL:', signedUrlData.signedUrl.substring(0, 100) + '...');
    
    // Create a FormData object for the file upload
    const formData = new FormData();
    formData.append('file', file);
    
    console.log('Uploading file directly to CloudConvert using signed URL');
    
    // Use the signed URL directly to convert the file
    let conversionResponse;
    try {
      // Make sure we're doing a POST request with the FormData
      conversionResponse = await fetch(signedUrlData.signedUrl, {
        method: 'POST',
        body: formData
      });
      
      console.log('CloudConvert response status:', conversionResponse.status);
      
      if (!conversionResponse.ok) {
        const errorText = await conversionResponse.text();
        console.error('CloudConvert conversion error:', errorText);
        console.error('Response status:', conversionResponse.status);
        console.error('Response headers:', Object.fromEntries(conversionResponse.headers.entries()));
        throw new Error(`CloudConvert conversion failed: ${errorText} (Status: ${conversionResponse.status})`);
      }
    } catch (fetchError: any) {
      console.error('Network error during CloudConvert conversion:', fetchError);
      console.error('Failed URL:', signedUrlData.signedUrl.substring(0, 100) + '...');
      throw new Error(`Network error during CloudConvert conversion: ${fetchError.message}`);
    }
    
    // Get the converted file as blob
    let convertedBlob;
    try {
      convertedBlob = await conversionResponse.blob();
      console.log('Converted file blob received, size:', convertedBlob.size);
    } catch (blobError: any) {
      console.error('Error getting blob from response:', blobError);
      throw new Error(`Error getting converted file: ${blobError.message}`);
    }
    
    // Convert blob to base64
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
