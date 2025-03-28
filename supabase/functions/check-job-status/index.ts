
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.208.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper function to format file size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Check if CloudConvert API key is available
    const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');
    if (!CLOUDCONVERT_API_KEY) {
      console.error('CloudConvert API key is not set in environment variables');
      throw new Error('CloudConvert API key is not configured');
    } else {
      console.log('CloudConvert API key is available');
    }

    // Parse the request body to get the job ID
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

    // Call CloudConvert API to check job status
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
      taskCount: data.data.tasks.length
    });

    // Log details of each task
    console.log('Task status details:');
    for (const task of data.data.tasks) {
      console.log(`Task ${task.id}: ${task.operation}, status: ${task.status}`);
    }

    // Check if job is complete and get download URL if available
    const isComplete = data.data.status === 'finished';
    let downloadUrl = null;
    let fileSize = null;

    if (isComplete) {
      // Find the export task
      const exportTask = data.data.tasks.find(task => task.operation.startsWith('export/'));
      if (exportTask && exportTask.status === 'finished' && exportTask.result && exportTask.result.files) {
        downloadUrl = exportTask.result.files[0].url;
        fileSize = exportTask.result.files[0].size;
        
        // Log conversion results
        console.log('Conversion completed successfully:', {
          originalType: 'audio/video',
          convertedType: 'audio/mp3',
          convertedSize: formatFileSize(fileSize),
          compressionStatus: 'Compressed',
          bitrate: '128 kbps',
          downloadUrl: downloadUrl ? 'Available' : 'Not available'
        });
        
        console.log(`Prepared file is ready for Whisper upload: converted-audio.mp3, final size: ${formatFileSize(fileSize)}`);
      }
    }

    // Check for errors in any task
    const failedTasks = data.data.tasks.filter(task => task.status === 'error');
    const errors = failedTasks.map(task => ({
      operation: task.operation,
      errors: task.message || 'Unknown error'
    }));

    return new Response(
      JSON.stringify({
        success: true,
        status: data.data.status,
        complete: isComplete,
        downloadUrl,
        fileSize,
        error: failedTasks.length > 0,
        errorDetails: errors.length > 0 ? errors : undefined
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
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
