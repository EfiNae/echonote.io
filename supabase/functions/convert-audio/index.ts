
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
        fileSize: body?.fileSize,
        processingMode: body?.processingMode || 'client'
      });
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
            preset: 'mp3'
          },
          'export-1': {
            operation: 'export/url',
            input: 'task-1'
          }
        },
        tag: `echonote-${jobId}`
      };
      
      try {
        // Create API request to CloudConvert with JWT token as Bearer token
        const response = await fetch('https://api.cloudconvert.com/v2/jobs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
          },
          body: JSON.stringify(job)
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('CloudConvert API error:', errorText);
          throw new Error(`CloudConvert API error: ${response.status} ${errorText}`);
        }
        
        const responseData = await response.json();
        console.log('CloudConvert job created successfully', {
          jobId: responseData.data.id,
          tasks: Object.keys(responseData.data.tasks).length
        });
        
        // Get the upload task
        const uploadTask = responseData.data.tasks.find(task => task.operation === 'import/upload');
        
        if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
          throw new Error('Upload task not found in CloudConvert response');
        }
        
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
      console.log('Using server-side storage processing mode with proper API approach', { filePath });
      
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
              preset: 'mp3'
            },
            'export-1': {
              operation: 'export/url',
              input: 'task-1'
            }
          },
          tag: `echonote-${jobId}`
        };
        
        // Create the job with JWT token as Bearer token
        const createResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
          },
          body: JSON.stringify(job)
        });
        
        if (!createResponse.ok) {
          const errorText = await createResponse.text();
          console.error('CloudConvert API error:', errorText);
          throw new Error(`CloudConvert API error: ${createResponse.status} ${errorText}`);
        }
        
        const jobData = await createResponse.json();
        console.log('CloudConvert job created successfully', {
          jobId: jobData.data.id,
          tasks: Object.keys(jobData.data.tasks || {}).length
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
        formData.append('file', new Blob([await fileData.arrayBuffer()]), fileName || 'audio.ogg');
        
        // Upload the file
        const uploadResponse = await fetch(uploadUrl, {
          method: 'POST',
          body: formData
        });
        
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          console.error('Error uploading file to CloudConvert:', errorText);
          throw new Error(`Failed to upload file to CloudConvert: ${uploadResponse.status} ${errorText}`);
        }
        
        console.log('File uploaded successfully to CloudConvert');
        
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
