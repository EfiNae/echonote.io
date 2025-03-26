
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
    console.log('check-job-status function invoked');
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed', {
        jobId: body?.jobId,
        originalPath: body?.originalPath
      });
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { jobId, originalPath } = body || {};
    
    if (!jobId) {
      console.error('No job ID provided in request');
      throw new Error('No job ID provided');
    }

    try {
      // Check the job status
      const jobStatus = await checkJobStatus(jobId);
      
      console.log('CloudConvert job status:', jobStatus);
      
      if (jobStatus.status === 'finished') {
        // If the job is finished, download the converted file
        const exportTask = jobStatus.tasks.find((task: any) => task.name === 'export-file');
        
        if (!exportTask || !exportTask.result || !exportTask.result.files || exportTask.result.files.length === 0) {
          throw new Error('No output files found in the finished job');
        }
        
        const outputFile = exportTask.result.files[0];
        const convertedFileData = await downloadConvertedFile(outputFile.url);
        
        console.log('Downloaded converted file', {
          url: outputFile.url,
          size: convertedFileData.length,
          filename: outputFile.filename
        });
        
        // Clean up the original file if we have its path
        if (originalPath) {
          try {
            const { error: deleteError } = await supabaseAdmin
              .storage
              .from('temp_audio')
              .remove([originalPath]);
            
            if (deleteError) {
              console.warn('Warning: Could not delete temporary file:', deleteError);
            } else {
              console.log('Temporary original file deleted successfully');
            }
          } catch (cleanupError) {
            console.warn('Warning: Error during file cleanup:', cleanupError);
          }
        }
        
        // Return the converted file data
        return new Response(
          JSON.stringify({
            success: true,
            status: 'finished',
            base64Data: convertedFileData,
            filename: outputFile.filename,
            mimeType: 'audio/mpeg'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } else if (jobStatus.status === 'error') {
        // If the job failed, return the error
        throw new Error(`CloudConvert job failed: ${jobStatus.message || 'Unknown error'}`);
      } else {
        // If the job is still processing, return the current status
        return new Response(
          JSON.stringify({
            success: true,
            status: jobStatus.status,
            message: 'Job is still processing'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } catch (error: any) {
      console.error('Error checking job status:', error);
      throw error;
    }
    
  } catch (error: any) {
    console.error('Error in check-job-status function:', error);
    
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
 * Check the status of a CloudConvert job
 */
async function checkJobStatus(jobId: string) {
  console.log('Checking CloudConvert job status', { jobId });
  
  try {
    const response = await fetch(`${CLOUDCONVERT_API_URL}/jobs/${jobId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      console.error('CloudConvert API error:', errorData);
      throw new Error(`CloudConvert API error: ${response.status} - ${JSON.stringify(errorData)}`);
    }
    
    const data = await response.json();
    console.log('CloudConvert job status response:', data);
    
    return {
      id: data.data.id,
      status: data.data.status,
      tasks: data.data.tasks,
      message: data.data.message || null
    };
    
  } catch (error) {
    console.error('Error checking CloudConvert job status:', error);
    throw error;
  }
}

/**
 * Download a converted file from CloudConvert
 */
async function downloadConvertedFile(url: string): Promise<string> {
  console.log('Downloading converted file', { url });
  
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to download converted file: ${response.status} - ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const base64Data = base64Encode(new Uint8Array(arrayBuffer));
    
    return base64Data;
    
  } catch (error) {
    console.error('Error downloading converted file:', error);
    throw error;
  }
}
