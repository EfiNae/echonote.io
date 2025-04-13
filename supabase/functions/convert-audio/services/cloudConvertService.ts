
import { corsHeaders } from '../utils/corsHeaders.ts';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * Creates a CloudConvert job for client-side processing
 */
export const createClientSideJob = async (
  apiKey: string, 
  fileName: string, 
  fileFormat: string, 
  fileSize?: number
) => {
  // Generate a unique job ID
  const jobId = crypto.randomUUID();
  console.log('Generated unique job ID', { jobId });
  
  // Log conversion intent
  console.log(`Preparing to convert ${fileName || 'file'} from ${fileFormat} to MP3 (client-side processing)`);
  
  // Build the job configuration
  const job = {
    tasks: {
      'import-1': {
        operation: 'import/upload'
      },
      'task-1': {
        operation: 'convert',
        input: 'import-1',
        output_format: 'mp3',
        engine: 'ffmpeg',
        preset: 'mp3',
        audio_codec: 'mp3',
        audio_bitrate: 128, // Increased from 64 to 128 kbps for better quality
        audio_channels: 1,
        audio_normalize: true, // Re-enabled audio normalization for consistent levels
        audio_sample_rate: 44100, // Added explicit sample rate for better quality
        ffmpeg_options: '-ar 44100 -q:a 0' // Added custom FFmpeg options for better quality
      },
      'export-1': {
        operation: 'export/url',
        input: 'task-1'
      }
    },
    tag: `echonote-${jobId}`
  };
  
  console.log('Sending job configuration to CloudConvert API');
  console.log('Job configuration:', JSON.stringify(job));
  
  // Create API request to CloudConvert with JWT token as Bearer token
  const url = 'https://api.cloudconvert.com/v2/jobs';
  console.log(`Making request to: ${url}`);
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(job)
  });
  
  console.log('CloudConvert API response status:', response.status);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error('CloudConvert API error:', errorText);
    console.error('Full response object:', {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    // Check for specific error types
    if (response.status === 403) {
      // API key permission issue
      throw new Error(`CloudConvert API key has insufficient permissions. Error: ${errorText}`);
    } else if (response.status === 401) {
      // Authentication failure
      throw new Error(`CloudConvert API authentication failed. Error: ${errorText}`);
    } else {
      throw new Error(`CloudConvert API error: ${response.status} ${errorText}`);
    }
  }
  
  // Parse response data
  const responseData = await response.json();
  console.log('CloudConvert response parsed successfully');
  
  console.log('CloudConvert job created successfully', {
    jobId: responseData.data.id,
    tasks: Object.keys(responseData.data.tasks || {}).length
  });
  
  // Get the upload task
  const uploadTask = responseData.data.tasks.find(task => task.operation === 'import/upload');
  
  if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
    throw new Error('Upload task not found in CloudConvert response');
  }
  
  // Log successful job preparation
  console.log(`CloudConvert job ${responseData.data.id} ready for client-side upload of ${fileName || 'file'}`);
  console.log(`Final MP3 will be prepared for Whisper after client uploads file (estimated original size: ${fileSize ? (fileSize / 1024 / 1024).toFixed(2) + ' MB' : 'unknown'})`);
  
  return {
    success: true,
    uploadUrl: uploadTask.result.form.url,
    uploadParameters: uploadTask.result.form.parameters,
    jobId: responseData.data.id
  };
};

/**
 * Creates a CloudConvert job for server-side processing and uploads the file
 */
export const processServerSideConversion = async (
  apiKey: string,
  fileData: Blob,
  fileName: string,
  filePath: string,
  supabaseAdmin: any
) => {
  // Log successful download with enhanced file metadata
  console.log('File downloaded successfully from storage', { 
    fileSize: fileData.size,
    sizeInMB: fileData.size ? (fileData.size / 1024 / 1024).toFixed(2) + ' MB' : 'unknown',
    contentType: fileData.type
  });
  
  // Extract file format from content type or file extension with fallback
  const downloadedFileFormat = fileData.type ? fileData.type.split('/')[1] || 'unknown' : 
                               fileName ? fileName.split('.').pop() || 'unknown' : 'unknown';
  
  console.log(`Preparing to convert downloaded file from ${downloadedFileFormat} to MP3 (server-side processing)`);
  
  // Generate a unique job ID
  const jobId = crypto.randomUUID();
  console.log('Generated unique job ID', { jobId });
  
  // Build the job configuration for direct API integration
  const job = {
    tasks: {
      'import-1': {
        operation: 'import/upload'
      },
      'task-1': {
        operation: 'convert',
        input: 'import-1',
        output_format: 'mp3',
        engine: 'ffmpeg',
        preset: 'mp3',
        audio_codec: 'mp3',
        audio_bitrate: 128, // Increased from 64 to 128 kbps for better quality
        audio_channels: 1,
        audio_normalize: true, // Re-enabled audio normalization
        audio_sample_rate: 44100, // Added explicit sample rate
        ffmpeg_options: '-ar 44100 -q:a 0' // Custom FFmpeg options for better quality
      },
      'export-1': {
        operation: 'export/url',
        input: 'task-1'
      }
    },
    tag: `echonote-${jobId}`
  };
  
  console.log('Sending job configuration to CloudConvert API');
  
  // Create the job with JWT token as Bearer token
  const createResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(job)
  });
  
  console.log('CloudConvert API response status:', createResponse.status);
  
  if (!createResponse.ok) {
    const errorText = await createResponse.text();
    console.error('CloudConvert API error:', errorText);
    throw new Error(`CloudConvert API error: ${createResponse.status} ${errorText}`);
  }
  
  const jobData = await createResponse.json();
  console.log('CloudConvert job created successfully', {
    jobId: jobData.data.id,
    tasks: jobData.data.tasks?.length || 0
  });
  
  // Get the upload task
  const uploadTask = jobData.data.tasks.find(task => task.operation === 'import/upload');
  
  if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
    throw new Error('Upload task not found in CloudConvert response');
  }
  
  // Upload the file to CloudConvert
  const uploadUrl = uploadTask.result.form.url;
  const formData = new FormData();
  
  // Add all parameters from the form
  for (const [key, value] of Object.entries(uploadTask.result.form.parameters)) {
    formData.append(key, value as string);
  }
  
  // Add the file
  const uploadFileName = fileName || 'audio.ogg';
  formData.append('file', new Blob([await fileData.arrayBuffer()]), uploadFileName);
  
  console.log(`Uploading file '${uploadFileName}' to CloudConvert (size: ${fileData.size ? (fileData.size / 1024 / 1024).toFixed(2) + ' MB' : 'unknown'})`);
  
  // Upload the file
  const uploadResponse = await fetch(uploadUrl, {
    method: 'POST',
    body: formData
  });
  
  console.log('CloudConvert upload response status:', uploadResponse.status);
  
  if (!uploadResponse.ok) {
    const errorText = await uploadResponse.text();
    console.error('Error uploading file to CloudConvert:', errorText);
    throw new Error(`Failed to upload file to CloudConvert: ${uploadResponse.status} ${errorText}`);
  }
  
  console.log('File uploaded successfully to CloudConvert');
  console.log(`Final MP3 being prepared for Whisper: jobId=${jobData.data.id}`);
  
  // Clean up the temporary file from storage
  try {
    const { error: deleteError } = await supabaseAdmin
      .storage
      .from('temp_audio')
      .remove([filePath]);
    
    if (deleteError) {
      console.warn('Warning: Could not delete temporary file:', deleteError);
    } else {
      console.log('Temporary file deleted successfully from Supabase storage');
    }
  } catch (cleanupError) {
    console.warn('Warning: Error during file cleanup:', cleanupError);
  }
  
  // Return the job ID for status checking
  return {
    success: true,
    message: "File conversion initiated",
    jobId: jobData.data.id
  };
};

/**
 * Validates the CloudConvert API key
 */
export const validateApiKey = (apiKey: string) => {
  if (!apiKey) {
    console.error('CLOUDCONVERT_API_KEY is not set in environment variables');
    throw new Error('CloudConvert API key is not configured');
  }
  
  // Log first 10 chars of API key for debugging (safe part of JWT)
  const keyPreview = apiKey.substring(0, 10) + '...';
  console.log(`CloudConvert API key is available: ${keyPreview}`);
  
  // Check if it's a JWT token (should start with "eyJ")
  if (!apiKey.startsWith('eyJ')) {
    console.warn('WARNING: CloudConvert API key does not appear to be a valid JWT token');
  }
  
  return true;
};
