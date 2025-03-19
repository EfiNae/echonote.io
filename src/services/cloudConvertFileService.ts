
import { blobToBase64 } from '@/utils/base64Utils';

/**
 * Uploads a file to CloudConvert for processing using the direct URL approach
 */
export const uploadToCloudConvert = async (
  uploadUrl: string,
  uploadFormData: Record<string, string>,
  fileBlob: Blob,
  fileName: string
): Promise<void> => {
  console.log('Uploading to CloudConvert direct URL...');
  const formData = new FormData();
  
  // Add all the parameters from the form first
  for (const [key, value] of Object.entries(uploadFormData)) {
    formData.append(key, value as string);
  }
  
  // Add the file last
  formData.append('file', fileBlob, fileName);
  
  try {
    const uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      // Don't include Content-Type header - let the browser set it with the boundary
    });
    
    if (!uploadResponse.ok) {
      let uploadErrorText = await uploadResponse.text();
      console.error('CloudConvert upload failed with status:', uploadResponse.status);
      console.error('Response body:', uploadErrorText);
      throw new Error(`CloudConvert upload failed: ${uploadResponse.statusText}`);
    }
    
    console.log('File uploaded to CloudConvert successfully');
  } catch (error) {
    console.error('Error during CloudConvert upload:', error);
    throw error;
  }
};

/**
 * Downloads the converted file from CloudConvert
 */
export const downloadConvertedFile = async (
  fileUrl: string
): Promise<string> => {
  console.log('Downloading converted file from:', fileUrl);
  
  try {
    // Download the converted file
    const downloadResponse = await fetch(fileUrl);
    if (!downloadResponse.ok) {
      throw new Error(`Failed to download converted file: ${downloadResponse.statusText}`);
    }
    
    // Convert to base64
    const convertedBlob = await downloadResponse.blob();
    let base64Data = await blobToBase64(convertedBlob);
    
    // Remove data URL prefix if present
    if (base64Data.includes('base64,')) {
      base64Data = base64Data.split('base64,')[1];
    }
    
    console.log('File converted successfully:', {
      processedSize: `${(base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    });
    
    return base64Data;
  } catch (error) {
    console.error('Error downloading converted file:', error);
    throw error;
  }
};
