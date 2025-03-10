
/**
 * Gets file extension from MIME type
 */
function getExtensionFromMimeType(mimeType: string): string {
  const extensionMap: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/quicktime': 'mov',
    'video/x-msvideo': 'avi',
    'video/webm': 'webm',
    'video/mpeg': 'mpg',
    'audio/mpeg': 'mp3',
    'audio/wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
    'audio/aac': 'aac',
    'audio/flac': 'flac'
  };
  
  return extensionMap[mimeType] || 'mp4';
}

/**
 * Converts file using CloudConvert API
 * @param base64Data Base64 encoded file data
 * @param originalType Original file MIME type
 * @returns Base64 encoded MP3 data, or null if conversion failed
 */
export async function convertUsingCloudConvert(base64Data: string, originalType: string): Promise<string | null> {
  const logWithTimestamp = (message: string, data = {}) => {
    console.log(`[${new Date().toISOString()}] CloudConvert: ${message}`, data);
  };

  try {
    logWithTimestamp('Starting CloudConvert process', { originalFileType: originalType });
    const apiKey = Deno.env.get('CLOUDCONVERT_API_KEY');
    
    if (!apiKey) {
      throw new Error('CloudConvert API key not configured');
    }

    // Verify API key is not empty or malformed
    if (apiKey.length < 10) {
      throw new Error('CloudConvert API key appears to be invalid (too short)');
    }

    // Determine input file extension
    const inputExt = getExtensionFromMimeType(originalType);
    logWithTimestamp(`Input file determined as .${inputExt} format`);

    // Validate base64 data
    if (!base64Data || base64Data.length < 100) {
      throw new Error('Invalid base64 data: too short or empty');
    }

    // 1. Create job
    logWithTimestamp('Creating CloudConvert job...');
    
    // Log the request URL and headers (without the auth token)
    logWithTimestamp('Request details', {
      url: 'https://api.cloudconvert.com/v2/jobs',
      method: 'POST',
      hasAuthHeader: !!apiKey,
      bodySize: JSON.stringify({
        tasks: {
          'upload-file': {
            operation: 'import/base64',
            filename: `input.${inputExt}`
          },
          'convert-task': {
            operation: 'convert',
            input: 'upload-file',
            output_format: 'mp3',
          },
          'download-file': {
            operation: 'export/base64',
            input: 'convert-task'
          }
        }
      }).length
    });

    const createJobResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tasks: {
          'upload-file': {
            operation: 'import/base64',
            file: base64Data,
            filename: `input.${inputExt}`
          },
          'convert-task': {
            operation: 'convert',
            input: 'upload-file',
            output_format: 'mp3',
            audio_bitrate: '128',
            audio_frequency: '44100'
          },
          'download-file': {
            operation: 'export/base64',
            input: 'convert-task'
          }
        }
      })
    });

    const statusCode = createJobResponse.status;
    const statusText = createJobResponse.statusText;
    
    logWithTimestamp('Job creation response status', { 
      status: statusCode, 
      statusText: statusText 
    });

    if (!createJobResponse.ok) {
      const errorData = await createJobResponse.text();
      logWithTimestamp('CloudConvert job creation failed', { 
        statusCode,
        statusText,
        errorData
      });
      throw new Error(`CloudConvert job creation failed: ${statusCode} ${statusText} - ${errorData}`);
    }

    const jobData = await createJobResponse.json();
    const jobId = jobData.data.id;
    logWithTimestamp(`CloudConvert job created with ID: ${jobId}`);

    // 2. Track the progress of each task
    let allTasksCompleted = false;
    let downloadTask = null;
    let errorTask = null;
    const MAX_ATTEMPTS = 30;
    const POLLING_DELAY = 3000; // 3 seconds between polls
    let attempts = 0;
    
    while (!allTasksCompleted && attempts < MAX_ATTEMPTS) {
      attempts++;
      logWithTimestamp(`Checking job status (attempt ${attempts}/${MAX_ATTEMPTS})...`);
      
      await new Promise(resolve => setTimeout(resolve, POLLING_DELAY));
      
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });
      
      if (!statusResponse.ok) {
        const errorText = await statusResponse.text();
        logWithTimestamp(`CloudConvert status check failed on attempt ${attempts}`, {
          statusCode: statusResponse.status,
          errorText
        });
        
        // If we're at the max attempts, throw an error
        if (attempts >= MAX_ATTEMPTS) {
          throw new Error(`CloudConvert status check failed after ${MAX_ATTEMPTS} attempts: ${errorText}`);
        }
        
        // Otherwise, try again
        continue;
      }
      
      const statusData = await statusResponse.json();
      const jobStatus = statusData.data.status;
      logWithTimestamp(`Job status: ${jobStatus} (attempt ${attempts}/${MAX_ATTEMPTS})`);
      
      // Log the status of each task
      const tasks = statusData.data.tasks;
      if (Array.isArray(tasks)) {
        let taskStatusSummary = 'Task statuses:\n';
        let hasErrors = false;
        let allFinished = true;
        
        for (const task of tasks) {
          taskStatusSummary += `- ${task.name}: ${task.status}`;
          
          // Add more details if available
          if (task.percent) {
            taskStatusSummary += ` (${task.percent}%)`;
          }
          
          if (task.status === 'error' && task.message) {
            taskStatusSummary += ` - Error: ${task.message}`;
            hasErrors = true;
            errorTask = task;
          }
          
          if (task.status !== 'finished' && task.status !== 'error') {
            allFinished = false;
          }
          
          taskStatusSummary += '\n';
          
          // Check if this is the download task and it's finished
          if (task.name === 'download-file' && task.status === 'finished') {
            downloadTask = task;
          }
        }
        
        logWithTimestamp(taskStatusSummary);
        
        // If we have a finished download task, we're done
        if (downloadTask) {
          logWithTimestamp('Download task completed successfully');
          allTasksCompleted = true;
          break;
        }
        
        // If we've found an error, stop checking
        if (hasErrors) {
          logWithTimestamp('Error detected in tasks', { 
            errorTask: errorTask?.name,
            errorMessage: errorTask?.message
          });
          throw new Error(`CloudConvert task failed: ${errorTask?.message || 'Unknown error'}`);
        }
        
        // If all tasks are finished but we don't have a download task, something went wrong
        if (allFinished && !downloadTask) {
          logWithTimestamp('All tasks finished but no download task found');
          throw new Error('CloudConvert process completed but no download task was found');
        }
      } else {
        logWithTimestamp('No tasks array found in response');
      }
      
      // Check if the job is completed or has failed
      if (jobStatus === 'error') {
        logWithTimestamp('Job failed with error');
        throw new Error('CloudConvert job failed with status: error');
      }
    }
    
    // If we've reached max attempts and didn't complete, throw an error
    if (!allTasksCompleted) {
      logWithTimestamp(`Job did not complete after ${MAX_ATTEMPTS} attempts`);
      throw new Error(`CloudConvert conversion timed out after ${MAX_ATTEMPTS * POLLING_DELAY / 1000} seconds`);
    }
    
    if (!downloadTask) {
      logWithTimestamp('No download task found after job completed');
      throw new Error('CloudConvert completed but no download task was available');
    }
    
    // 3. Get the result from the download task
    logWithTimestamp(`Fetching conversion result for task ID: ${downloadTask.id}`);
    const resultResponse = await fetch(`https://api.cloudconvert.com/v2/tasks/${downloadTask.id}/result`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    
    if (!resultResponse.ok) {
      const errorText = await resultResponse.text();
      logWithTimestamp('CloudConvert result retrieval failed', {
        statusCode: resultResponse.status,
        errorText
      });
      throw new Error(`CloudConvert result retrieval failed: ${errorText}`);
    }
    
    const resultData = await resultResponse.json();
    
    if (!resultData.data || !resultData.data.base64) {
      logWithTimestamp('No base64 data found in result', resultData);
      throw new Error('CloudConvert returned empty result data');
    }
    
    const base64Mp3 = resultData.data.base64;
    const outputSize = Math.round((base64Mp3.length * 3) / 4);
    
    logWithTimestamp('CloudConvert conversion completed successfully', {
      outputSize: `${(outputSize / 1024 / 1024).toFixed(2)}MB`
    });
    
    return base64Mp3;
  } catch (error) {
    logWithTimestamp('CloudConvert conversion error', {
      message: error.message,
      stack: error.stack
    });
    return null;
  }
}
