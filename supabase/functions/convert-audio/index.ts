
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert API configuration
const CLOUDCONVERT_API_URL = 'https://api.cloudconvert.com/v2';
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');

// Create a Supabase client with the service role key for storage access
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('convert-audio function invoked');
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed', {
        filePath: body?.filePath,
        fileType: body?.fileType,
        fileName: body?.fileName,
        fileSize: body?.fileSize
      });
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { filePath, fileName, fileType, fileSize } = body || {};
    
    if (!filePath) {
      console.error('No file path provided in request');
      throw new Error('No file path provided');
    }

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
      
      console.log('File downloaded successfully from storage', { 
        fileSize: fileData.size,
        contentType: fileData.type
      });
      
      // Create a CloudConvert job for the file
      const jobResult = await createCloudConvertJob(fileData, fileName, fileType);
      
      console.log('CloudConvert job created successfully', { 
        jobId: jobResult.id,
        uploadUrl: jobResult.uploadUrl,
        status: jobResult.status
      });
      
      // Upload the file to CloudConvert
      await uploadFileToCloudConvert(jobResult.uploadUrl, fileData);
      
      console.log('File uploaded to CloudConvert successfully');
      
      return new Response(
        JSON.stringify({
          success: true,
          message: "File conversion initiated",
          jobId: jobResult.id,
          status: jobResult.status
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
      
    } catch (error: any) {
      console.error('Error in file conversion:', error);
      throw new Error(`File conversion failed: ${error.message || 'Unknown error'}`);
    }
    
  } catch (error: any) {
    console.error('Error in convert-audio function:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

/**
 * Create a job in CloudConvert to convert the file
 */
async function createCloudConvertJob(fileData: Blob, fileName: string, fileType: string) {
  console.log('Creating CloudConvert job', { fileName, fileType });
  
  // Determine the input and output formats
  const inputFormat = fileType.split('/')[1] || 'mp4';
  
  // Configure the job
  const jobData = {
    tasks: {
      'import-file': {
        operation: 'import/upload'
      },
      'convert-file': {
        operation: 'convert',
        input: 'import-file',
        output_format: 'mp3',
        engine: 'ffmpeg',
        audio_codec: 'mp3',
        audio_bitrate: 128
      },
      'export-file': {
        operation: 'export/url',
        input: 'convert-file'
      }
    }
  };
  
  try {
    // Make the API request with proper JWT Bearer token authentication
    const response = await fetch(`${CLOUDCONVERT_API_URL}/jobs`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(jobData)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      console.error('CloudConvert API error:', errorData);
      throw new Error(`CloudConvert API error: ${response.status} - ${JSON.stringify(errorData)}`);
    }
    
    const data = await response.json();
    console.log('CloudConvert job response:', data);
    
    // Extract the needed information
    const importTask = data.data.tasks.find((task: any) => task.name === 'import-file');
    
    if (!importTask || !importTask.result || !importTask.result.form) {
      throw new Error('Invalid response from CloudConvert API');
    }
    
    return {
      id: data.data.id,
      uploadUrl: importTask.result.form.url,
      parameters: importTask.result.form.parameters,
      status: data.data.status
    };
    
  } catch (error) {
    console.error('Error creating CloudConvert job:', error);
    throw error;
  }
}

/**
 * Upload a file to CloudConvert using the provided upload URL
 */
async function uploadFileToCloudConvert(uploadUrl: string, fileData: Blob) {
  console.log('Uploading file to CloudConvert', { uploadUrl });
  
  try {
    const formData = new FormData();
    formData.append('file', fileData);
    
    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData
    });
    
    if (!response.ok) {
      let errorText = await response.text();
      try {
        // Try to parse as JSON for more detailed error
        errorText = JSON.stringify(JSON.parse(errorText));
      } catch (e) {
        // If not JSON, use as is
      }
      
      console.error('CloudConvert upload error:', errorText);
      throw new Error(`CloudConvert upload error: ${response.status} - ${errorText}`);
    }
    
    return await response.json();
    
  } catch (error) {
    console.error('Error uploading to CloudConvert:', error);
    throw error;
  }
}
