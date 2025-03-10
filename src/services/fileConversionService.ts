import { supabase } from '@/integrations/supabase/client';

// Helper function to convert File to base64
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

// Helper function to convert base64 to Blob
export const base64ToBlob = (base64: string, type: string): Blob => {
  const byteCharacters = atob(base64);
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

// Helper function to convert Blob to base64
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

// Setup CloudConvert job
export const setupCloudConvertJob = async (
  base64File: string,
  fileName: string,
  fileType: string
): Promise<{
  jobId: string;
  uploadUrl: string;
  uploadFormData: Record<string, string>;
  fileData: string;
}> => {
  console.log('Setting up CloudConvert job...');
  
  // Get CloudConvert job setup from edge function
  const { data: jobData, error: setupError } = await supabase.functions.invoke('convert-audio', {
    body: {
      fileData: base64File,
      fileName: fileName,
      fileType: fileType
    }
  });

  if (setupError) {
    console.error('Error setting up CloudConvert job:', setupError);
    throw new Error(`Error setting up CloudConvert job: ${setupError.message || 'Unknown error'}`);
  }

  if (!jobData || !jobData.uploadUrl || !jobData.uploadFormData) {
    console.error('Invalid response from convert-audio service:', jobData);
    throw new Error('Invalid CloudConvert job setup received');
  }

  console.log('CloudConvert job created:', {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl ? 'Valid' : 'Invalid',
  });

  return {
    jobId: jobData.jobId,
    uploadUrl: jobData.uploadUrl,
    uploadFormData: jobData.uploadFormData,
    fileData: jobData.fileData
  };
};

// Upload file to CloudConvert
export const uploadToCloudConvert = async (
  uploadUrl: string,
  uploadFormData: Record<string, string>,
  fileBlob: Blob,
  fileName: string
): Promise<void> => {
  console.log('Uploading to CloudConvert...');
  const formData = new FormData();
  
  // Add all the parameters from the form first
  for (const [key, value] of Object.entries(uploadFormData)) {
    formData.append(key, value as string);
  }
  
  // Add the file last
  formData.append('file', fileBlob, fileName);
  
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

// Check CloudConvert job status and get result
export const checkCloudConvertJobStatus = async (
  jobId: string,
  pollTimeout: number = 60000
): Promise<string> => {
  const startTime = Date.now();
  let convertedFileUrl: string | null = null;
  
  while (!convertedFileUrl && Date.now() - startTime < pollTimeout) {
    // Poll job status
    const { data: statusData, error: statusError } = await supabase.functions.invoke('check-job-status', {
      body: {
        jobId: jobId
      }
    });
    
    if (statusError) {
      console.error('Error checking job status:', statusError);
      throw new Error(`Error checking job status: ${statusError.message}`);
    }
    
    if (statusData.status === 'finished' && statusData.exportUrl) {
      convertedFileUrl = statusData.exportUrl;
      break;
    } else if (statusData.status === 'error') {
      throw new Error(`File conversion failed: ${statusData.message || 'Unknown error'}`);
    }
    
    // Wait before polling again
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  if (!convertedFileUrl) {
    throw new Error('Conversion timed out after 60 seconds');
  }
  
  return convertedFileUrl;
};

// Download and convert the file from CloudConvert
export const downloadConvertedFile = async (
  fileUrl: string
): Promise<string> => {
  console.log('Downloading converted file from:', fileUrl);
  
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
};

// Process audio through CloudConvert
export const convertAudioFile = async (
  file: File
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing audio file through CloudConvert:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Convert file to base64
  const base64File = await fileToBase64(file);
  
  try {
    // Setup CloudConvert job
    const { jobId, uploadUrl, uploadFormData, fileData } = await setupCloudConvertJob(base64File, file.name, file.type);
    
    // Create file blob from base64
    const fileBlob = base64ToBlob(fileData, file.type);
    
    // Upload to CloudConvert
    await uploadToCloudConvert(uploadUrl, uploadFormData, fileBlob, file.name);
    
    // Check job status and get result URL
    const convertedFileUrl = await checkCloudConvertJobStatus(jobId);
    
    // Download and process the converted file
    const processedBase64 = await downloadConvertedFile(convertedFileUrl);
    
    return {
      processedBase64,
      processMimeType: 'audio/mpeg'  // Default to MP3 output format
    };
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};
