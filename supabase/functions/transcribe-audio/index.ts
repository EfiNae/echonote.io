
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { audioData, userContext, fileType } = await req.json()
    
    console.log('Received request with context:', {
      userType: userContext?.userType,
      field: userContext?.field,
      hasTopics: Boolean(userContext?.topics),
      audioDataLength: audioData?.length,
      fileType
    })

    if (!audioData) {
      throw new Error('No audio data provided')
    }

    let audioToProcess = audioData;
    let audioMimeType = 'audio/mp3';

    // If file is not already MP3 and needs conversion
    if (fileType && !fileType.includes('audio/mp3') && !fileType.includes('audio/mpeg')) {
      console.log('File needs conversion. Converting using CloudConvert...', { originalType: fileType })
      
      try {
        const cloudConvertResult = await convertUsingCloudConvert(audioData, fileType);
        if (cloudConvertResult) {
          console.log('CloudConvert conversion successful');
          audioToProcess = cloudConvertResult;
        } else {
          console.warn('CloudConvert conversion failed, falling back to original audio');
        }
      } catch (conversionError) {
        console.error('Error during CloudConvert conversion:', conversionError);
        console.log('Continuing with original audio format');
      }
    }

    // Clean up the base64 string
    const base64Clean = audioToProcess.replace(/[\n\r\s]/g, '')
    
    console.log('Cleaned base64 string:', {
      length: base64Clean.length,
      start: base64Clean.substring(0, 100),
      end: base64Clean.substring(base64Clean.length - 100)
    })

    // Add padding if necessary
    const padding = base64Clean.length % 4
    const paddedBase64 = padding ? 
      base64Clean.padEnd(base64Clean.length + (4 - padding), '=') : 
      base64Clean

    // Test base64 decoding
    try {
      const decodedSize = atob(paddedBase64).length
      console.log('Successfully converted base64 to binary, size:', decodedSize)
    } catch (e) {
      console.error('Base64 decoding error:', e)
      throw new Error(`Invalid base64 encoding: ${e.message}`)
    }

    // Prepare form data for OpenAI
    const formData = new FormData()
    const blob = new Blob([Uint8Array.from(atob(paddedBase64), c => c.charCodeAt(0))], { type: audioMimeType })
    formData.append('file', blob, 'audio.mp3')
    formData.append('model', 'whisper-1')

    console.log('Sending request to OpenAI Whisper API')
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: formData
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('OpenAI API error:', error)
      throw new Error(`OpenAI API error: ${error}`)
    }

    const transcriptionResult = await response.json()
    
    if (!transcriptionResult.text) {
      throw new Error('No transcription received from OpenAI')
    }

    console.log('Transcription received, fetching system prompt')

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Fetch the system prompt
    const { data: promptData, error: promptError } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'summarization')
      .single()

    if (promptError) {
      console.error('Error fetching system prompt:', promptError)
      throw new Error(`Failed to fetch system prompt: ${promptError.message}`)
    }

    if (!promptData?.content) {
      throw new Error('System prompt not found')
    }

    // Process user topics into an array if it's a string
    const topics = Array.isArray(userContext?.topics) 
      ? userContext.topics 
      : typeof userContext?.topics === 'string' 
        ? [userContext.topics]
        : []

    console.log('User context prepared:', {
      userType: userContext?.userType || 'general users',
      topics: topics,
      field: userContext?.field,
      hasPreferences: Boolean(userContext?.ai_preferences)
    })

    // Replace placeholders in the system prompt
    const systemPrompt = promptData.content
      .replace('{userType}', userContext?.userType || 'general users')
      .replace('{topics}', topics.join(', '))

    console.log('Final system prompt to be sent to OpenAI:', {
      originalPrompt: promptData.content,
      finalPrompt: systemPrompt,
      replacements: {
        userType: userContext?.userType || 'general users',
        topics: topics.join(', ')
      }
    })

    // Generate summary using GPT
    console.log('Sending chat completion request to OpenAI with the following structure:', {
      model: 'gpt-4o-mini',
      messageCount: 2,
      systemPromptLength: systemPrompt.length,
      transcriptionLength: transcriptionResult.text.length
    })

    const completion = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Please summarize this transcription:\n\n${transcriptionResult.text}` }
        ]
      })
    })

    if (!completion.ok) {
      const error = await completion.text()
      console.error('OpenAI API error (summary):', error)
      throw new Error(`OpenAI summary error: ${error}`)
    }

    const summary = await completion.json()
    console.log('Summary generated successfully:', {
      summaryLength: summary.choices[0].message.content.length,
      responseTokens: summary.usage?.total_tokens
    })

    return new Response(
      JSON.stringify({
        transcription: transcriptionResult.text,
        summary: summary.choices[0].message.content
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in transcribe-audio:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

/**
 * Converts file using CloudConvert API
 * @param base64Data Base64 encoded file data
 * @param originalType Original file MIME type
 * @returns Base64 encoded MP3 data, or null if conversion failed
 */
async function convertUsingCloudConvert(base64Data: string, originalType: string): Promise<string | null> {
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
