
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from './utils/cors.ts'
import { validateAndCleanBase64 } from './utils/base64.ts'
import { convertUsingCloudConvert } from './utils/cloudConvert.ts'
import { transcribeWithWhisper, summarizeWithGPT } from './services/openai.ts'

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
      fileType,
      estimatedSize: audioData ? `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB` : 'unknown'
    })

    if (!audioData) {
      throw new Error('No audio data provided')
    }

    let audioToProcess = audioData;
    let audioMimeType = 'audio/mp3';
    let conversionStatus = 'not_needed';

    // If file is not already MP3 and needs conversion
    if (fileType && !fileType.includes('audio/mp3') && !fileType.includes('audio/mpeg')) {
      console.log('File needs conversion:', { 
        originalType: fileType,
        dataLength: audioData.length,
        estimatedSize: `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
      });
      
      conversionStatus = 'started';
      try {
        console.log('Starting CloudConvert conversion process...');
        const cloudConvertResult = await convertUsingCloudConvert(audioData, fileType);
        
        if (cloudConvertResult) {
          console.log('CloudConvert conversion successful', {
            resultLength: cloudConvertResult.length,
            estimatedSize: `${(cloudConvertResult.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
          });
          audioToProcess = cloudConvertResult;
          conversionStatus = 'success';
        } else {
          console.warn('CloudConvert conversion failed, falling back to original audio');
          conversionStatus = 'failed';
        }
      } catch (conversionError) {
        console.error('Error during CloudConvert conversion:', conversionError);
        console.log('Continuing with original audio format');
        conversionStatus = 'error';
      }
    }

    console.log(`Conversion status: ${conversionStatus}`);

    // Clean and validate base64 data
    console.log('Cleaning and validating base64 data...');
    const paddedBase64 = validateAndCleanBase64(audioToProcess);

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Transcribe audio with Whisper API
    console.log('Sending request to OpenAI Whisper API...');
    const transcription = await transcribeWithWhisper(paddedBase64, audioMimeType);
    console.log('Transcription complete', { length: transcription.length });

    // Fetch the system prompt
    console.log('Fetching system prompt from database...');
    const { data: promptData, error: promptError } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'summarization')
      .single()

    if (promptError) {
      console.error('Error fetching system prompt:', promptError);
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

    console.log('User context prepared:', {
      userType: userContext?.userType || 'general users',
      topics: topics,
      field: userContext?.field,
      hasPreferences: Boolean(userContext?.ai_preferences)
    });

    // Replace placeholders in the system prompt
    const systemPrompt = promptData.content
      .replace('{userType}', userContext?.userType || 'general users')
      .replace('{topics}', topics.join(', '));

    console.log('Final system prompt to be sent to OpenAI:', {
      promptLength: systemPrompt.length,
      transcriptionLength: transcription.length
    });

    // Generate summary using GPT
    console.log('Generating summary with OpenAI...');
    const summary = await summarizeWithGPT(systemPrompt, transcription);
    console.log('Summary generation complete', { length: summary.length });

    return new Response(
      JSON.stringify({
        transcription: transcription,
        summary: summary,
        conversionStatus: conversionStatus
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in transcribe-audio:', error);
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
