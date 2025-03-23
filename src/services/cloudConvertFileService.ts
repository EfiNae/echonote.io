
import { blobToBase64 } from '@/utils/base64Utils';

/**
 * Uploads a file to CloudConvert for processing using the signed URL approach
 */
export const uploadToCloudConvert = async (
  uploadUrl: string,
  uploadFormData: Record<string, string>,
  fileBlob: Blob,
  fileName: string
): Promise<void> => {
  console.log('Uploading to CloudConvert using signed URL...');
  console.log('Upload URL:', uploadUrl.substring(0, 30) + '...');
  console.log('File details:', {
    fileName: fileName,
    fileSize: `${(fileBlob.size / 1024 / 1024).toFixed(2)}MB`,
    fileType: fileBlob.type
  });
  console.log('Form data:', uploadFormData);
  
  // Create a fresh FormData object
  const formData = new FormData();
  
  // Add form parameters first
  for (const [key, value] of Object.entries(uploadFormData)) {
    formData.append(key, value as string);
    console.log(`Adding form field: ${key} = ${value}`);
  }
  
  // Add the file last, using 'file' as the field name
  console.log('Adding file to form data with field name "file"');
  formData.append('file', fileBlob, fileName);
  
  try {
    // Log the form data entries for debugging
    const formDataEntries = Array.from(formData.entries()).map(([key, value]) => {
      if (value instanceof Blob) {
        return [key, `[Blob ${value.size} bytes]`];
      }
      return [key, value];
    });
    console.log('FormData entries:', Object.fromEntries(formDataEntries));
    
    console.log('Sending POST request to CloudConvert:', {
      url: uploadUrl.substring(0, 30) + '...',
      method: 'POST',
      timestamp: new Date().toISOString()
    });
    
    const startTime = Date.now();
    const uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      // Do NOT set Content-Type header - browser will set it with boundary
    });
    const endTime = Date.now();
    
    console.log('CloudConvert upload response received:', {
      status: uploadResponse.status,
      statusText: uploadResponse.statusText,
      responseTime: `${endTime - startTime}ms`,
      headers: uploadResponse.headers ? Object.fromEntries([...uploadResponse.headers.entries()]) : 'No headers',
      timestamp: new Date().toISOString()
    });
    
    // Try to get response body for better error logging
    let responseBody;
    try {
      responseBody = await uploadResponse.text();
      console.log('Response body:', responseBody.substring(0, 500) + (responseBody.length > 500 ? '...' : ''));
    } catch (e) {
      console.log('Could not get response body:', e);
    }
    
    if (!uploadResponse.ok) {
      console.error('CloudConvert upload failed with status:', uploadResponse.status);
      console.error('Response body:', responseBody || 'No response body available');
      
      throw new Error(`CloudConvert upload failed (${uploadResponse.status}): ${uploadResponse.statusText}. Response: ${responseBody?.slice(0, 500) || 'No response body'}`);
    }
    
    console.log('File uploaded to CloudConvert successfully');
  } catch (error) {
    console.error('Error during CloudConvert upload:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    
    // Add more context to the error
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      throw new Error(`Network error when uploading to CloudConvert: ${error.message}. This could be due to CORS, network connectivity, or an invalid URL.`);
    }
    throw error;
  }
};

/**
 * Downloads the converted file from CloudConvert
 */
export const downloadConvertedFile = async (
  fileUrl: string
): Promise<string> => {
  console.log('Downloading converted file from:', fileUrl.substring(0, 30) + '...');
  
  try {
    const startTime = Date.now();
    console.log('Starting download request at:', new Date().toISOString());
    
    // Download the converted file
    const downloadResponse = await fetch(fileUrl);
    const endTime = Date.now();
    
    console.log('Download response received:', {
      status: downloadResponse.status,
      statusText: downloadResponse.statusText,
      responseTime: `${endTime - startTime}ms`,
      headers: downloadResponse.headers ? Object.fromEntries([...downloadResponse.headers.entries()]) : 'No headers',
      timestamp: new Date().toISOString()
    });
    
    if (!downloadResponse.ok) {
      let errorText;
      try {
        errorText = await downloadResponse.text();
        console.error('Download error response body:', errorText);
      } catch (e) {
        console.error('Could not read download error response body:', e);
        errorText = 'Unable to extract response text';
      }
      
      console.error('Download failed with status:', downloadResponse.status);
      console.error('Response body:', errorText || 'No response body available');
      throw new Error(`Failed to download converted file (${downloadResponse.status}): ${downloadResponse.statusText}. Response: ${errorText ? errorText.slice(0, 500) : 'No response body'}`);
    }
    
    // Convert to base64
    const convertedBlob = await downloadResponse.blob();
    console.log('Downloaded file blob:', {
      size: `${(convertedBlob.size / 1024 / 1024).toFixed(2)}MB`,
      type: convertedBlob.type,
      timestamp: new Date().toISOString()
    });
    
    console.log('Converting downloaded blob to base64...');
    let base64Data = await blobToBase64(convertedBlob);
    
    // Remove data URL prefix if present
    if (base64Data.includes('base64,')) {
      base64Data = base64Data.split('base64,')[1];
    }
    
    console.log('File converted successfully:', {
      processedSize: `${(base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
      base64Length: base64Data.length,
      timestamp: new Date().toISOString()
    });
    
    return base64Data;
  } catch (error) {
    console.error('Error downloading converted file:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    
    // Add more context to the error
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      throw new Error(`Network error when downloading converted file: ${error.message}. This could be due to CORS, network connectivity, or an invalid URL.`);
    }
    throw error;
  }
};
