
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Create a Supabase client with the service role key for storage access
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// Helper function to format file size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// Helper function to extract file extension from file name
function getFileExtension(fileName: string): string {
  const parts = fileName.split('.');
  return parts.length > 1 ? `.${parts.pop()}` : 'unknown';
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('convert-audio function invoked');
    
    // Verify CloudConvert API key is available and log partial key for debugging
    const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');
    if (!CLOUDCONVERT_API_KEY) {
      console.error('CLOUDCONVERT_API_KEY is not set in environment variables');
      throw new Error('CloudConvert API key is not configured');
    } else {
      // Log first 10 chars of API key for debugging (safe part of JWT)
      const keyPreview = CLOUDCONVERT_API_KEY.substring(0, 10) + '...';
      console.log(`CloudConvert API key is available: ${keyPreview}`);
      
      // Check if it's a JWT token (should start with "eyJ")
      if (!CLOUDCONVERT_API_KEY.startsWith('eyJ')) {
        console.warn('WARNING: CloudConvert API key does not appear to be a valid JWT token');
      }
    }
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed', {
        filePath: body?.filePath,
        fileName: body?.fileName,
        fileType: body?.fileType,
        fileSize: body?.fileSize,
        processingMode: body?.processingMode || 'client'
      });

      // Log original file format
      const originalFormat = body?.fileName ? getFileExtension(body.fileName) : 'unknown';
      const originalSizeFormatted = formatFileSize(body?.fileSize || 0);
      
      console.log(`Original file details: format=${originalFormat}, size=${originalSizeFormatted}, type=${body?.fileType || 'unknown'}`);
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { filePath, fileName, fileType, fileSize, processingMode = 'client' } = body || {};
    
    // Client-side processing (direct upload to CloudConvert from browser)
    if (processingMode === 'client') {
      console.log('Using client-side direct upload mode');
      
      // Generate a unique job ID
      const jobId = crypto.randomUUID();
      console.log('Generated unique job ID', { jobId });
      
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
            audio_bitrate: 128, // 128 kbps bitrate
            audio_channels: 1, // Mono for smaller file size
            audio_normalize: true // Normalize audio levels
          },
          'export-1': {
            operation: 'export/url',
            input: 'task-1'
          }
        },
        tag: `echonote-${jobId}`
      };
      
      // Log the conversion settings
      console.log('Audio conversion settings:', {
        outputFormat: 'mp3',
        engine: 'ffmpeg',
        bitrate: '128 kbps',
        channels: 'mono',
        normalize: true
      });
      
      try {
        console.log('Sending job configuration to CloudConvert API');
        console.log('Job configuration:', JSON.stringify(job));
        
        // Create API request to CloudConvert with JWT token as Bearer token
        const url = 'https://api.cloudconvert.com/v2/jobs';
        console.log(`Making request to: ${url}`);
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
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
        let responseData;
        try {
          responseData = await response.json();
          console.log('CloudConvert response parsed successfully');
        } catch (parseError) {
          console.error('Error parsing CloudConvert response:', parseError);
          throw new Error('Invalid response format from CloudConvert API');
        }
        
        console.log('CloudConvert job created successfully', {
          jobId: responseData.data.id,
          tasks: Object.keys(responseData.data.tasks || {}).length
        });
        
        // Get the upload task
        const uploadTask = responseData.data.tasks.find(task => task.operation === 'import/upload');
        
        if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
          console.error('Upload task not found in response:', responseData);
          throw new Error('Upload task not found in CloudConvert response');
        }
        
        // Log details for Whisper preparation
        console.log('File will be prepared for Whisper transcription', {
          originalFormat,
          originalSize: originalSizeFormatted,
          targetFormat: 'MP3',
          targetBitrate: '128 kbps',
          compressionStatus: 'Will be compressed during conversion',
          estimatedSizeReduction: 'Approximately 60-80% smaller than original'
        });
        console.log(`Prepared file will be ready for Whisper upload after CloudConvert job completion. JobID: ${responseData.data.id}`);
        
        // Return the upload information to the client
        return new Response(
          JSON.stringify({
            success: true,
            uploadUrl: uploadTask.result.form.url,
            uploadParameters: uploadTask.result.form.parameters,
            jobId: responseData.data.id
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } catch (error) {
        console.error('Error creating CloudConvert job:', error);
        throw new Error(`Failed to create CloudConvert job: ${error.message}`);
      }
    }
    // Server-side processing (using Supabase storage)
    else if (processingMode === 'storage' && filePath) {
      console.log('Using server-side storage processing mode', { filePath });
      
      try {
        // Download the file from Supabase storage
        console.log('Downloading file from Supabase storage', { bucket: 'temp_audio', path: filePath });
        const { data: fileData, error: downloadError } = await supabaseAdmin
          .storage
          .from('temp_audio')
          .download(filePath);
          
        if (downloadError) {
          console.error('Error downloading file from storage:', downloadError);
          throw new Error(`Failed to download file from storage: ${downloadError.message}`);
        }
        
        if (!fileData) {
          console.error('No file data received from storage');
          throw new Error('Could not retrieve file data from storage');
        }
        
        const originalFormat = getFileExtension(fileName || filePath);
        const originalSize = fileData.size;
        const originalSizeFormatted = formatFileSize(originalSize);
        
        console.log('File downloaded successfully from storage', { 
          fileSize: fileData.size,
          fileSizeFormatted: originalSizeFormatted,
          contentType: fileData.type,
          format: originalFormat
        });
        
        // Create API request to CloudConvert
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
              audio_bitrate: 128, // Changed from '128k' to 128 (number) to fix INVALID_OPTION error
              audio_channels: 1, // Mono for smaller file size
              audio_normalize: true // Normalize audio levels
            },
            'export-1': {
              operation: 'export/url',
              input: 'task-1'
            }
          },
          tag: `echonote-${jobId}`
        };
        
        // Log the conversion settings
        console.log('Audio conversion settings:', {
          outputFormat: 'mp3',
          engine: 'ffmpeg',
          bitrate: '128 kbps',
          channels: 'mono',
          normalize: true,
          originalSize: originalSizeFormatted
        });
        
        console.log('Sending job configuration to CloudConvert API');
        
        // Create the job with JWT token as Bearer token
        const createResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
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
          console.error('Upload task not found in response:', jobData);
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
        formData.append('file', new Blob([await fileData.arrayBuffer()]), fileName || 'audio.ogg');
        
        console.log('Uploading file to CloudConvert');
        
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
        
        // Log details for Whisper preparation
        console.log('File is being prepared for Whisper transcription', {
          originalFormat,
          originalSize: originalSizeFormatted,
          targetFormat: 'MP3', 
          targetBitrate: '128 kbps',
          compressionStatus: 'Being compressed during conversion',
          estimatedSizeReduction: 'Approximately 60-80% smaller than original'
        });
        console.log(`Prepared file will be ready for Whisper upload after CloudConvert job completion. JobID: ${jobData.data.id}`);
        
        // Clean up the temporary file from storage
        try {
          const { error: deleteError } = await supabaseAdmin
            .storage
            .from('temp_audio')
            .remove([filePath]);
          
          if (deleteError) {
            console.warn('Warning: Could not delete temporary file:', deleteError);
          } else {
            console.log('Temporary file deleted successfully');
          }
        } catch (cleanupError) {
          console.warn('Warning: Error during file cleanup:', cleanupError);
        }
        
        // Return the job ID for status checking
        return new Response(
          JSON.stringify({
            success: true,
            message: "File conversion initiated",
            jobId: jobData.data.id
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } catch (error: any) {
        console.error('Error in file processing:', error);
        throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
      }
    } else {
      throw new Error('Invalid processing mode or missing file path');
    }
    
  } catch (error: any) {
    console.error('Error in convert-audio function:', error);
    
    // Provide more helpful error message for common issues
    let errorMessage = error.message || 'Unknown error';
    let statusCode = 500;
    
    if (errorMessage.includes('CloudConvert API key has insufficient permissions')) {
      statusCode = 403;
      errorMessage = 'Your CloudConvert API key does not have the required permissions. Please visit https://app.cloudconvert.com/api/v2/keys and create a new API key with all necessary scopes (import/upload, export/url, convert).';
    } else if (errorMessage.includes('CloudConvert API authentication failed')) {
      statusCode = 401;
      errorMessage = 'Your CloudConvert API key is invalid. Please check or regenerate it at https://app.cloudconvert.com/api/v2/keys.';
    }
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage,
        timestamp: new Date().toISOString()
      }),
      { 
        status: statusCode, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

