/**
 * Uploads a file to CloudConvert for processing
 */
export const uploadToCloudConvert = async (
  uploadUrl: string,
  uploadFormData: Record<string, string>,
  file: File
): Promise<void> => {
  console.log('Uploading to CloudConvert...', {
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
    fileName: file.name
  });
  
  const formData = new FormData();
  
  // Add all the parameters from the form first
  for (const [key, value] of Object.entries(uploadFormData)) {
    formData.append(key, value as string);
  }
  
  // Add the file directly
  formData.append('file', file);
  
  const uploadResponse = await fetch(uploadUrl, {
    method: 'POST',
    body: formData
  });
  
  if (!uploadResponse.ok) {
    let uploadErrorText = await uploadResponse.text();
    try {
      // Try to parse as JSON for better error reporting
      const errorJson = JSON.parse(uploadErrorText);
      uploadErrorText = JSON.stringify(errorJson);
    } catch (e) {
      // Keep as text if not JSON
    }
    console.error('CloudConvert upload error:', uploadErrorText);
    throw new Error(`CloudConvert upload failed: ${uploadErrorText}`);
  }
  
  console.log('File uploaded to CloudConvert successfully');
};

/**
 * Downloads the converted file from CloudConvert
 */
export const downloadConvertedFile = async (
  fileUrl: string
): Promise<Blob> => {
  console.log('Downloading converted file from:', fileUrl);
  
  // Download the converted file
  const downloadResponse = await fetch(fileUrl);
  if (!downloadResponse.ok) {
    throw new Error(`Failed to download converted file: ${downloadResponse.statusText}`);
  }
  
  // Return the blob directly
  const convertedBlob = await downloadResponse.blob();
  
  console.log('File converted successfully:', {
    processedSize: `${(convertedBlob.size / 1024 / 1024).toFixed(2)}MB`,
  });
  
  return convertedBlob;
};
