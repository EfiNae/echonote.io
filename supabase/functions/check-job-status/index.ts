
// Import dependencies
import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { corsHeaders } from './utils/corsHeaders.ts';
import { createErrorResponse } from './utils/errorHandler.ts';

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('check-job-status function invoked');
    
    // Check if CloudConvert API key is available
    const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');
    if (!CLOUDCONVERT_API_KEY) {
      console.error('CLOUDCONVERT_API_KEY is not set in environment variables');
      throw new Error('CloudConvert API key is not configured');
    }
    console.log('CloudConvert API key is available');
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed:', body);
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { jobId } = body || {};
    
    if (!jobId) {
      throw new Error('Job ID is required');
    }
    
    console.log('Checking status for job:', { jobId });
    
    // Make API request to CloudConvert
    const response = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
      }
    });
    
    console.log('CloudConvert API response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('CloudConvert API error:', errorText);
      throw new Error(`CloudConvert API error: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    
    console.log('Job status retrieved:', {
      jobId: data.data.id,
      status: data.data.status,
      taskCount: data.data.tasks?.length || 0
    });
    
    // Check if the job is complete
    // Job status can be "processing", "finished", "error"
    const isComplete = data.data.status === 'finished';
    const isError = data.data.status === 'error';
    
    console.log('Task status details:');
    for (const task of data.data.tasks || []) {
      console.log(`Task ${task.id}: ${task.operation}, status: ${task.status}`);
      
      // Enhanced logging for conversion task results
      if (task.operation === 'convert' && task.status === 'finished' && task.result) {
        const inputFileSize = task.result.input_size || 'unknown';
        const outputFileSize = task.result.size || 'unknown';
        const compression = (inputFileSize !== 'unknown' && outputFileSize !== 'unknown') 
          ? Math.round((1 - (outputFileSize / inputFileSize)) * 100) 
          : 'unknown';
        const bitrate = task.result.audio_bitrate || 'unknown';
        
        console.log(`Conversion results - Input: ${inputFileSize} bytes, Output: ${outputFileSize} bytes`);
        console.log(`Compression achieved: ${compression !== 'unknown' ? `${compression}%` : 'unknown'}`);
        console.log(`Audio bitrate: ${bitrate}`);
      }
    }
    
    // If the job is finished, get the download URL
    let downloadUrl = null;
    if (isComplete) {
      const exportTask = data.data.tasks.find(task => task.operation === 'export/url');
      if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
        downloadUrl = exportTask.result.files[0].url;
        const fileName = exportTask.result.files[0].filename || 'unknown';
        const fileSize = exportTask.result.files[0].size || 'unknown';
        
        console.log(`Final MP3 ready for Whisper: ${fileName}, Size: ${fileSize} bytes`);
        console.log(`Download URL available: ${downloadUrl ? 'Yes' : 'No'}`);
      }
    }
    
    // If there's an error or if the job is complete but no download URL is found
    if (isError || (isComplete && !downloadUrl)) {
      // Check for specific error information in tasks
      const errorDetails = data.data.tasks
        .filter(task => task.status === 'error' && task.errors && task.errors.length > 0)
        .map(task => ({
          operation: task.operation,
          errors: task.errors.map(err => `${err.code}: ${err.message}`).join(', ')
        }));
      
      if (errorDetails.length > 0) {
        console.error('Task errors detected:', errorDetails);
      }
    }
    
    // Find conversion task to extract metrics
    const conversionTask = data.data.tasks.find(task => 
      task.operation === 'convert' && task.status === 'finished' && task.result);
    
    // Extract conversion metrics if available
    let conversionInfo = undefined;
    if (conversionTask && conversionTask.result) {
      conversionInfo = {
        inputSize: conversionTask.result.input_size,
        outputSize: conversionTask.result.size,
        compressionPercent: conversionTask.result.input_size && conversionTask.result.size 
          ? Math.round((1 - (conversionTask.result.size / conversionTask.result.input_size)) * 100)
          : undefined,
        bitrate: conversionTask.result.audio_bitrate
      };
    }
    
    return new Response(
      JSON.stringify({
        status: data.data.status,
        complete: isComplete,
        downloadUrl: downloadUrl,
        error: isError ? true : false,
        errorDetails: isError ? data.data.tasks
          .filter(task => task.status === 'error' && task.errors && task.errors.length > 0)
          .map(task => ({
            operation: task.operation,
            errors: task.errors.map(err => `${err.code}: ${err.message}`).join(', ')
          })) : null,
        conversionInfo
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return createErrorResponse(error);
  }
});
