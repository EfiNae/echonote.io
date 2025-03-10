
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from './utils/cors.ts'
import { validateAndCleanBase64 } from './utils/base64.ts'
import { convertUsingCloudConvert } from './utils/cloudConvert.ts'
import { transcribeWithWhisper, summarizeWithGPT } from './services/openai.ts'

serve(async (req) => {
  // Add timestamp to all logs for better debugging
  const logWithTimestamp = (message, data = {}) => {
    console.log(`[${new Date().toISOString()}] ${message}`, data);
  };

  logWithTimestamp('Request received');

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logWithTimestamp('Processing request body');
    const { audioData, userContext, fileType, originalMimeType } = await req.json();
    
    logWithTimestamp('Received request with context', {
      userType: userContext?.userType,
      field: userContext?.field,
      hasTopics: Boolean(userContext?.topics),
      audioDataLength: audioData?.length,
      fileType,
      originalMimeType: originalMimeType || fileType,
      estimatedSize: audioData ? `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB` : 'unknown'
    });

    if (!audioData) {
      throw new Error('No audio data provided');
    }

    let audioToProcess = audioData;
    let audioMimeType = 'audio/mp3';
    let conversionStatus = 'not_needed';

    // Check if the file is already an MP3 format (both mp3 and mpeg are acceptable)
    const isAlreadyMp3 = fileType === 'audio/mp3' || 
                          fileType === 'audio/mpeg' || 
                          (originalMimeType && (
                            originalMimeType === 'audio/mp3' || 
                            originalMimeType === 'audio/mpeg'
                          ));

    // Only convert if not already MP3/MPEG
    if (!isAlreadyMp3) {
      logWithTimestamp('File needs conversion', { 
        originalType: originalMimeType || fileType,
        dataLength: audioData.length,
        estimatedSize: `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
      });
      
      conversionStatus = 'started';
      try {
        logWithTimestamp('Starting CloudConvert conversion process');
        const cloudConvertResult = await convertUsingCloudConvert(audioData, originalMimeType || fileType);
        
        if (cloudConvertResult) {
          logWithTimestamp('CloudConvert conversion successful', {
            resultLength: cloudConvertResult.length,
            estimatedSize: `${(cloudConvertResult.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
          });
          audioToProcess = cloudConvertResult;
          conversionStatus = 'success';
        } else {
          logWithTimestamp('CloudConvert conversion failed, falling back to original audio');
          conversionStatus = 'failed';
        }
      } catch (conversionError) {
        logWithTimestamp('Error during CloudConvert conversion', {
          error: conversionError.message,
          stack: conversionError.stack
        });
        logWithTimestamp('Continuing with original audio format');
        conversionStatus = 'error';
      }
    } else {
      logWithTimestamp('File is already in MP3/MPEG format, skipping conversion');
    }

    logWithTimestamp(`Conversion status: ${conversionStatus}`);

    // Clean and validate base64 data
    logWithTimestamp('Cleaning and validating base64 data');
    const paddedBase64 = validateAndCleanBase64(audioToProcess);

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Transcribe audio with Whisper API
    logWithTimestamp('Sending request to OpenAI Whisper API');
    const transcription = await transcribeWithWhisper(paddedBase64, audioMimeType);
    logWithTimestamp('Transcription complete', { length: transcription.length });

    // Fetch the system prompt
    logWithTimestamp('Fetching system prompt from database');
    const { data: promptData, error: promptError } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'summarization')
      .single();

    if (promptError) {
      logWithTimestamp('Error fetching system prompt', promptError);
      throw new Error(`Failed to fetch system prompt: ${promptError.message}`);
    }

    if (!promptData?.content) {
      throw new Error('System prompt not found');
    }

    // Process user topics into an array if it's a string
    const topics = Array.isArray(userContext?.topics) 
      ? userContext.topics 
      : typeof userContext?.topics === 'string' 
        ? [userContext.topics]
        : [];

    logWithTimestamp('User context prepared', {
      userType: userContext?.userType || 'general users',
      topics: topics,
      field: userContext?.field,
      hasPreferences: Boolean(userContext?.ai_preferences)
    });

    // Replace placeholders in the system prompt
    const systemPrompt = promptData.content
      .replace('{userType}', userContext?.userType || 'general users')
      .replace('{topics}', topics.join(', '));

    logWithTimestamp('Final system prompt to be sent to OpenAI', {
      promptLength: systemPrompt.length,
      transcriptionLength: transcription.length
    });

    // Generate summary using GPT
    logWithTimestamp('Generating summary with OpenAI');
    const summary = await summarizeWithGPT(systemPrompt, transcription);
    logWithTimestamp('Summary generation complete', { length: summary.length });

    logWithTimestamp('Processing completed successfully, returning response');
    return new Response(
      JSON.stringify({
        transcription: transcription,
        summary: summary,
        conversionStatus: conversionStatus
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    logWithTimestamp('Error in transcribe-audio function', {
      message: error.message,
      stack: error.stack
    });
    return new Response(
      JSON.stringify({ 
        error: error.message,
        stack: error.stack
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
