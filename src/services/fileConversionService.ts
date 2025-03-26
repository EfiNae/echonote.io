
import { supabase } from '@/integrations/supabase/client';

/**
 * Converts audio files to a format suitable for transcription
 * This service handles file conversion via CloudConvert
 */
export const convertAudioFile = async (
  file: File,
  statusCallback?: (message: string) => void
): Promise<{ processedBase64: string; processMimeType: string }> => {
  if (statusCallback) statusCallback('Preparing audio file conversion...');
  
  console.log('Processing audio file:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  try {
    // For smaller files, we can process directly
    if (file.size <= 10 * 1024 * 1024 && isAlreadyCompatibleFormat(file.type)) {
      console.log('File is already in a compatible format and under size limit, processing directly');
      if (statusCallback) statusCallback('Processing file directly...');
      return await processFileDirectly(file);
    } else {
      // For larger files or incompatible formats, we'll use CloudConvert
      console.log('Using CloudConvert for file conversion');
      if (statusCallback) statusCallback('Uploading and converting file format...');
      return await processWithCloudConvert(file, statusCallback);
    }
  } catch (error: any) {
    console.error('Error in file conversion:', error);
    throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Checks if the file is already in a compatible format for transcription
 */
const isAlreadyCompatibleFormat = (mimeType: string): boolean => {
  // List of formats that are already optimized or don't need conversion
  const compatibleFormats = [
    'audio/mpeg', // MP3
    'audio/mp3',
    'audio/mp4' // AAC
  ];
  
  return compatibleFormats.includes(mimeType);
};

/**
 * Process smaller files directly in the browser
 */
const processFileDirectly = async (file: File): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Processing file directly in browser');
  
  // Convert file to base64
  const base64Data = await fileToBase64(file);
  const base64Content = base64Data.split(',')[1];
  
  return {
    processedBase64: base64Content,
    processMimeType: file.type
  };
};

/**
 * Uses CloudConvert to convert the file to a format suitable for transcription
 * Uses client-side handling for reliability
 */
const processWithCloudConvert = async (
  file: File,
  statusCallback?: (message: string) => void
): Promise<{ processedBase64: string; processMimeType: string }> => {
  console.log('Using CloudConvert for format conversion');
  
  try {
    // First check if we need to upload to storage or can convert directly
    let responseData;
    
    if (file.size > 25 * 1024 * 1024) {
      // For very large files, we first upload to storage
      if (statusCallback) statusCallback('Uploading large file to temporary storage...');
      
      // Generate a unique ID for this file
      const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
      const fileExtension = file.name.split('.').pop();
      const uniqueFileName = `${fileId}.${fileExtension}`;
      
      // Check if user is authenticated
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('User not authenticated. Please log in to upload files.');
      }
      
      // Upload to Supabase storage
      const { error: uploadError } = await supabase
        .storage
        .from('temp_audio')
        .upload(`uploads/${uniqueFileName}`, file);
      
      if (uploadError) {
        throw new Error(`Failed to upload file: ${uploadError.message}`);
      }
      
      // Call the server function using storage mode
      const { data, error } = await supabase.functions.invoke('convert-audio', {
        body: {
          filePath: `uploads/${uniqueFileName}`,
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          processingMode: 'storage'
        }
      });
      
      if (error || !data) {
        throw new Error(`Server conversion failed: ${error?.message || 'No data returned'}`);
      }
      
      responseData = data;
    } else {
      // For smaller files, we can use direct client-side upload
      if (statusCallback) statusCallback('Preparing CloudConvert job...');
      
      // Get signed URL for CloudConvert
      const { data, error } = await supabase.functions.invoke('convert-audio', {
        body: {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          processingMode: 'client'
        }
      });
      
      if (error || !data) {
        throw new Error(`Server setup failed: ${error?.message || 'No data returned'}`);
      }
      
      responseData = data;
    }
    
    // Check if we have the data we need
    if (!responseData.signedUrl) {
      throw new Error('Invalid response: No signed URL received');
    }
    
    // Now handle the CloudConvert process through the browser
    if (statusCallback) statusCallback('Uploading to CloudConvert...');
    
    // If we have fileBase64 from storage, use that instead of the original file
    const fileToUpload = responseData.fileBase64 
      ? dataURLtoFile(`data:${responseData.fileType};base64,${responseData.fileBase64}`, responseData.fileName)
      : file;
    
    console.log('Opening CloudConvert page for manual conversion', { url: responseData.signedUrl });
    if (statusCallback) statusCallback('Opening CloudConvert in a new window...');
    
    // Create form and submit to CloudConvert in a new window
    const convertedFile = await handleCloudConvertUpload(
      responseData.signedUrl, 
      fileToUpload,
      statusCallback
    );
    
    return {
      processedBase64: convertedFile.base64,
      processMimeType: 'audio/mpeg' // CloudConvert always outputs MP3
    };
  } catch (error: any) {
    console.error('CloudConvert processing error:', error);
    throw error;
  }
};

/**
 * Handles the CloudConvert flow by opening a new window and monitoring
 * the upload and conversion process
 */
const handleCloudConvertUpload = async (
  signedUrl: string,
  file: File,
  statusCallback?: (message: string) => void
): Promise<{ base64: string }> => {
  return new Promise((resolve, reject) => {
    // Open CloudConvert in a new window
    const convertWindow = window.open(signedUrl, '_blank');
    
    if (!convertWindow) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }
    
    if (statusCallback) statusCallback('CloudConvert opened. Please upload your file and wait for conversion...');
    
    // Create a simple popup for instructions
    const instructionsDiv = document.createElement('div');
    instructionsDiv.style.position = 'fixed';
    instructionsDiv.style.top = '10px';
    instructionsDiv.style.left = '10px';
    instructionsDiv.style.right = '10px';
    instructionsDiv.style.backgroundColor = '#f0f4ff';
    instructionsDiv.style.padding = '15px';
    instructionsDiv.style.borderRadius = '5px';
    instructionsDiv.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
    instructionsDiv.style.zIndex = '10000';
    instructionsDiv.innerHTML = `
      <h3 style="margin-top: 0; color: #4338ca;">CloudConvert Instructions</h3>
      <p style="margin-bottom: 5px;">1. In the new window, upload your file when prompted</p>
      <p style="margin-bottom: 5px;">2. Wait for the conversion to complete</p>
      <p style="margin-bottom: 5px;">3. Click the "Download" button when it appears</p>
      <p style="margin-bottom: 5px;">4. After downloading, return to this tab</p>
      <button id="cloud-convert-done" style="background: #4338ca; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; margin-top: 10px;">I've Downloaded the File</button>
    `;
    document.body.appendChild(instructionsDiv);
    
    // Add event listener to the button
    document.getElementById('cloud-convert-done')?.addEventListener('click', async () => {
      // Show file upload dialog
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'audio/mpeg,audio/mp3,.mp3';
      fileInput.style.display = 'none';
      document.body.appendChild(fileInput);
      
      fileInput.addEventListener('change', async (e) => {
        const files = (e.target as HTMLInputElement).files;
        if (files && files.length > 0) {
          const convertedFile = files[0];
          
          try {
            // Convert to base64
            const base64Data = await fileToBase64(convertedFile);
            const base64Content = base64Data.split(',')[1];
            
            // Remove the instructions div and file input
            document.body.removeChild(instructionsDiv);
            document.body.removeChild(fileInput);
            
            // Resolve with the converted file data
            resolve({ base64: base64Content });
          } catch (error) {
            reject(error);
          }
        }
      });
      
      fileInput.click();
    });
    
    // If user cancels, provide a way to abort
    const cancelButton = document.createElement('button');
    cancelButton.textContent = 'Cancel Conversion';
    cancelButton.style.position = 'fixed';
    cancelButton.style.bottom = '10px';
    cancelButton.style.right = '10px';
    cancelButton.style.backgroundColor = '#f43f5e';
    cancelButton.style.color = 'white';
    cancelButton.style.border = 'none';
    cancelButton.style.padding = '8px 16px';
    cancelButton.style.borderRadius = '4px';
    cancelButton.style.cursor = 'pointer';
    cancelButton.style.zIndex = '10000';
    
    cancelButton.addEventListener('click', () => {
      document.body.removeChild(instructionsDiv);
      document.body.removeChild(cancelButton);
      reject(new Error('Conversion cancelled by user'));
    });
    
    document.body.appendChild(cancelButton);
  });
};

/**
 * Convert a base64 data URL to a File object
 */
const dataURLtoFile = (dataUrl: string, filename: string): File => {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)![1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  
  return new File([u8arr], filename, { type: mime });
};

/**
 * Convert a file to a base64 string
 */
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

/**
 * Converts a base64 string to a Blob
 */
export const base64ToBlob = (base64: string, type: string): Blob => {
  const byteCharacters = atob(base64.split(',')[1] || base64);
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
