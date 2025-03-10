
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
    console.log('Starting CloudConvert process');
    const apiKey = Deno.env.get('CLOUDCONVERT_API_KEY');
    
    if (!apiKey) {
      throw new Error('CloudConvert API key not configured');
    }

    // 1. Create job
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
            filename: 'input.' + getExtensionFromMimeType(originalType)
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
      const errorText = await createJobResponse.text();
      console.error('CloudConvert job creation failed:', errorText);
      throw new Error(`CloudConvert job creation failed: ${errorText}`);
    }

    const jobData = await createJobResponse.json();
    console.log('CloudConvert job created:', jobData.data.id);

    // 2. Wait for job to complete (poll status)
    let jobStatus = 'waiting';
    let downloadTask = null;
    let maxRetries = 30; // 30 retries * 2 seconds = 60 seconds max wait time
    
    while (jobStatus !== 'finished' && maxRetries > 0) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobData.data.id}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });
      
      if (!statusResponse.ok) {
        const errorText = await statusResponse.text();
        console.error('CloudConvert status check failed:', errorText);
        throw new Error(`CloudConvert status check failed: ${errorText}`);
      }
      
      const statusData = await statusResponse.json();
      jobStatus = statusData.data.status;
      console.log('CloudConvert job status:', jobStatus);
      
      // Find the download task
      const tasks = statusData.data.tasks;
      for (const task of tasks) {
        if (task.name === 'download-file' && task.status === 'finished') {
          downloadTask = task;
          break;
        }
      }
      
      if (downloadTask) break;
      maxRetries--;
    }
    
    if (!downloadTask) {
      throw new Error('CloudConvert conversion timed out or failed');
    }
    
    // 3. Get the result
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
    const base64Mp3 = resultData.data.base64;
    
    console.log('CloudConvert conversion completed successfully');
    return base64Mp3;
  } catch (error) {
    console.error('CloudConvert conversion error:', error);
    return null;
  }
}
