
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
  try {
    console.log('Starting CloudConvert process', { originalFileType: originalType });
    const apiKey = Deno.env.get('CLOUDCONVERT_API_KEY');
    
    if (!apiKey) {
      throw new Error('CloudConvert API key not configured');
    }

    // Determine input file extension
    const inputExt = getExtensionFromMimeType(originalType);
    console.log(`Input file determined as .${inputExt} format`);

    // 1. Create job
    console.log('Creating CloudConvert job...');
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

    if (!createJobResponse.ok) {
      const errorData = await createJobResponse.text();
      console.error('CloudConvert job creation failed:', errorData);
      throw new Error(`CloudConvert job creation failed: ${errorData}`);
    }

    const jobData = await createJobResponse.json();
    const jobId = jobData.data.id;
    console.log(`CloudConvert job created with ID: ${jobId}`);

    // 2. Track the progress of each task
    let allTasksCompleted = false;
    let downloadTask = null;
    let errorTask = null;
    const MAX_ATTEMPTS = 30;
    const POLLING_DELAY = 3000; // 3 seconds between polls
    let attempts = 0;
    
    while (!allTasksCompleted && attempts < MAX_ATTEMPTS) {
      attempts++;
      console.log(`Checking job status (attempt ${attempts}/${MAX_ATTEMPTS})...`);
      
      await new Promise(resolve => setTimeout(resolve, POLLING_DELAY));
      
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });
      
      if (!statusResponse.ok) {
        const errorText = await statusResponse.text();
        console.error(`CloudConvert status check failed on attempt ${attempts}:`, errorText);
        
        // If we're at the max attempts, throw an error
        if (attempts >= MAX_ATTEMPTS) {
          throw new Error(`CloudConvert status check failed after ${MAX_ATTEMPTS} attempts: ${errorText}`);
        }
        
        // Otherwise, try again
        continue;
      }
      
      const statusData = await statusResponse.json();
      const jobStatus = statusData.data.status;
      console.log(`Job status: ${jobStatus} (attempt ${attempts}/${MAX_ATTEMPTS})`);
      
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
        
        console.log(taskStatusSummary);
        
        // If we have a finished download task, we're done
        if (downloadTask) {
          console.log('Download task completed successfully');
          allTasksCompleted = true;
          break;
        }
        
        // If we've found an error, stop checking
        if (hasErrors) {
          console.error('Error detected in tasks');
          throw new Error(`CloudConvert task failed: ${errorTask?.message || 'Unknown error'}`);
        }
        
        // If all tasks are finished but we don't have a download task, something went wrong
        if (allFinished && !downloadTask) {
          console.error('All tasks finished but no download task found');
          throw new Error('CloudConvert process completed but no download task was found');
        }
      } else {
        console.warn('No tasks array found in response');
      }
      
      // Check if the job is completed or has failed
      if (jobStatus === 'error') {
        console.error('Job failed with error');
        throw new Error('CloudConvert job failed with status: error');
      }
    }
    
    // If we've reached max attempts and didn't complete, throw an error
    if (!allTasksCompleted) {
      console.error(`Job did not complete after ${MAX_ATTEMPTS} attempts`);
      throw new Error(`CloudConvert conversion timed out after ${MAX_ATTEMPTS * POLLING_DELAY / 1000} seconds`);
    }
    
    if (!downloadTask) {
      console.error('No download task found after job completed');
      throw new Error('CloudConvert completed but no download task was available');
    }
    
    // 3. Get the result from the download task
    console.log(`Fetching conversion result for task ID: ${downloadTask.id}`);
    const resultResponse = await fetch(`https://api.cloudconvert.com/v2/tasks/${downloadTask.id}/result`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    
    if (!resultResponse.ok) {
      const errorText = await resultResponse.text();
      console.error('CloudConvert result retrieval failed:', errorText);
      throw new Error(`CloudConvert result retrieval failed: ${errorText}`);
    }
    
    const resultData = await resultResponse.json();
    
    if (!resultData.data || !resultData.data.base64) {
      console.error('No base64 data found in result:', resultData);
      throw new Error('CloudConvert returned empty result data');
    }
    
    const base64Mp3 = resultData.data.base64;
    const outputSize = Math.round((base64Mp3.length * 3) / 4);
    
    console.log('CloudConvert conversion completed successfully', {
      outputSize: `${(outputSize / 1024 / 1024).toFixed(2)}MB`
    });
    
    return base64Mp3;
  } catch (error) {
    console.error('CloudConvert conversion error:', error);
    return null;
  }
}
