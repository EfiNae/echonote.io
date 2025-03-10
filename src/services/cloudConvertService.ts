import { supabase } from '@/integrations/supabase/client';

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
