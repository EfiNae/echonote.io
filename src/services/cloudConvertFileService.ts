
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
  console.log('Upload URL:', uploadUrl);
  console.log('File details:', {
    fileName: fileName,
    fileSize: `${(fileBlob.size / 1024 / 1024).toFixed(2)}MB`,
    fileType: fileBlob.type
  });
  
  const formData = new FormData();
  
  // Add all the parameters from the form first
  for (const [key, value] of Object.entries(uploadFormData)) {
    formData.append(key, value as string);
    console.log(`Adding form field: ${key} = ${value}`);
  }
  
  // Add the file last
  console.log('Adding file to form data:', fileName);
  formData.append('file', fileBlob, fileName);
  
  try {
    // Log the form data keys being sent
    const formDataKeys = [...formData.keys()];
    console.log('Form data keys being sent:', formDataKeys);
    
    // Log the request that's about to be sent
    console.log('Sending POST request to CloudConvert:', {
      url: uploadUrl,
      method: 'POST',
      formDataKeys: formDataKeys,
      timestamp: new Date().toISOString()
    });
    
    const startTime = Date.now();
    const uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      // Do NOT set Content-Type header - browser will set it correctly with boundary
    });
    const endTime = Date.now();
    
    console.log('CloudConvert upload response received:', {
      status: uploadResponse.status,
      statusText: uploadResponse.statusText,
      responseTime: `${endTime - startTime}ms`,
      headers: Object.fromEntries([...uploadResponse.headers.entries()]),
    });
    
    if (!uploadResponse.ok) {
      let errorText = await uploadResponse.text();
      console.error('CloudConvert upload failed with status:', uploadResponse.status);
      console.error('Response body:', errorText);
      throw new Error(`CloudConvert upload failed (${uploadResponse.status}): ${uploadResponse.statusText}. Response: ${errorText.slice(0, 200)}...`);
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
    const startTime = Date.now();
    // Download the converted file
    const downloadResponse = await fetch(fileUrl);
    const endTime = Date.now();
    
    console.log('Download response received:', {
      status: downloadResponse.status,
      statusText: downloadResponse.statusText,
      responseTime: `${endTime - startTime}ms`,
      headers: Object.fromEntries([...downloadResponse.headers.entries()]),
    });
    
    if (!downloadResponse.ok) {
      const errorText = await downloadResponse.text();
      console.error('Download failed with status:', downloadResponse.status);
      console.error('Response body:', errorText);
      throw new Error(`Failed to download converted file (${downloadResponse.status}): ${downloadResponse.statusText}. Response: ${errorText.slice(0, 200)}...`);
    }
    
    // Convert to base64
    const convertedBlob = await downloadResponse.blob();
    console.log('Downloaded file blob:', {
      size: `${(convertedBlob.size / 1024 / 1024).toFixed(2)}MB`,
      type: convertedBlob.type
    });
    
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
