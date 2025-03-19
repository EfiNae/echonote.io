
/**
 * Uploads a file directly to CloudConvert for processing
 */
export const uploadToCloudConvert = async (
  directUrl: string,
  file: File
): Promise<string> => {
  console.log('Uploading to CloudConvert directly...', {
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
    fileName: file.name
  });
  
  const formData = new FormData();
  formData.append('file', file);
  
  const uploadResponse = await fetch(directUrl, {
    method: 'POST',
    body: formData
  });
  
  if (!uploadResponse.ok && !uploadResponse.redirected) {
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
  
  // If redirected, the response URL is the download URL
  if (uploadResponse.redirected) {
    console.log('File uploaded and converted, result URL:', uploadResponse.url);
    return uploadResponse.url;
  }
  
  // Try to extract download URL from response
  const responseText = await uploadResponse.text();
  const urlMatch = responseText.match(/https:\/\/storage\.cloudconvert\.com\/[^"'\s]+/);
  if (urlMatch && urlMatch[0]) {
    console.log('Extracted download URL:', urlMatch[0]);
    return urlMatch[0];
  }
  
  throw new Error('Could not extract file URL from CloudConvert response');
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
