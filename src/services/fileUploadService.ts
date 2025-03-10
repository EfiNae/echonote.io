import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export const handleFileTranscription = async (
  file: File,
  profile: UserProfile,
): Promise<{ transcription: string; summary: string }> => {
  console.log('Starting file transcription process:', {
    fileName: file.name,
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Convert file to base64
  const base64File = await fileToBase64(file);
  console.log('File converted to base64:', {
    base64Length: base64File.length,
    fileName: file.name,
    fileType: file.type
  });

  // Determine if we need to process the file
  const isAudioFile = file.type.startsWith('audio/');
  const isVideoFile = file.type.startsWith('video/');
  const isMp3File = file.type === 'audio/mp3' || file.type === 'audio/mpeg';
  
  let processedBase64: string;
  let processMimeType: string = 'audio/mpeg'; // Default to MP3 output format
  
  if (isAudioFile || isVideoFile) {
    try {
      console.log('Setting up CloudConvert job...');
      
      // Get CloudConvert job setup from edge function
      const { data: jobData, error: setupError } = await supabase.functions.invoke('convert-audio', {
        body: {
          fileData: base64File,
          fileName: file.name,
          fileType: file.type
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

      // Create file blob from base64
      const base64Data = jobData.fileData;
      const fileBlob = base64ToBlob(base64Data, file.type);
      
      // Upload to CloudConvert using form data approach
      console.log('Uploading to CloudConvert...');
      const formData = new FormData();
      
      // Add all the parameters from the form first
      for (const [key, value] of Object.entries(jobData.uploadFormData)) {
        formData.append(key, value as string);
      }
      
      // Add the file last
      formData.append('file', fileBlob, file.name);
      
      const uploadResponse = await fetch(jobData.uploadUrl, {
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
      
      // Wait for the job to complete and get the file
      const pollTimeout = 60000; // 1 minute timeout
      const startTime = Date.now();
      let convertedFileUrl = null;
      
      while (!convertedFileUrl && Date.now() - startTime < pollTimeout) {
        // Poll job status
        const { data: statusData, error: statusError } = await supabase.functions.invoke('check-job-status', {
          body: {
            jobId: jobData.jobId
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
      
      console.log('Downloading converted file from:', convertedFileUrl);
      
      // Download the converted file
      const downloadResponse = await fetch(convertedFileUrl);
      if (!downloadResponse.ok) {
        throw new Error(`Failed to download converted file: ${downloadResponse.statusText}`);
      }
      
      // Convert to base64
      const convertedBlob = await downloadResponse.blob();
      processedBase64 = await blobToBase64(convertedBlob);
      
      // Remove data URL prefix if present
      if (processedBase64.includes('base64,')) {
        processedBase64 = processedBase64.split('base64,')[1];
      }
      
      console.log('File converted successfully:', {
        processedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
        mimeType: processMimeType
      });
    } catch (error: any) {
      console.error('Error in file conversion:', error);
      throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
    }
  } else {
    throw new Error(`Unsupported file type: ${file.type}. Please upload an audio or video file.`);
  }

  console.log('Sending to transcription service', {
    base64Length: processedBase64.length,
    estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    mimeType: processMimeType
  });

  try {
    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: processedBase64,
        userContext: {
          userType: profile.user_type,
          field: profile.field,
          topics: profile.topics || [],
          ai_preferences: profile.ai_preferences || {}
        },
        fileType: processMimeType,
        originalMimeType: file.type,
        estimatedSize: `${(processedBase64.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
      }
    });

    if (error) {
      console.error('Transcription service error:', error);
      throw error;
    }

    if (!data?.transcription || !data?.summary) {
      console.error('Invalid response from transcription service:', data);
      throw new Error('No transcription or summary received from service');
    }

    console.log('Transcription complete', {
      transcriptionLength: data.transcription.length,
      summaryLength: data.summary.length
    });

    return {
      transcription: data.transcription,
      summary: data.summary
    };
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};

// Helper function to convert File to base64
const fileToBase64 = (file: File): Promise<string> => {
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
const base64ToBlob = (base64: string, type: string): Blob => {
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
const blobToBase64 = (blob: Blob): Promise<string> => {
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

export const createNote = async (
  profile: UserProfile,
  transcription: string,
  summary: string,
  fileType: string
): Promise<void> => {
  console.log('Creating note', {
    userId: profile.id,
    fileType,
    transcriptionLength: transcription.length,
    summaryLength: summary.length
  });

  try {
    const { error } = await supabase
      .from('notes')
      .insert({
        title: `Meeting Note ${new Date().toLocaleString()}`,
        content: transcription,
        summary: summary,
        type: 'audio' as const,
        user_id: profile.id,
        file_type: fileType
      });

    if (error) {
      console.error('Error creating note:', error);
      throw error;
    }

    console.log('Note created successfully');
  } catch (error) {
    console.error('Error in createNote:', error);
    throw error;
  }
};
