
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { Configuration, OpenAIApi } from 'https://esm.sh/openai@3.2.1'

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function logMemoryUsage(stage: string) {
  const memoryUsage = Deno.memoryUsage();
  console.log(`Memory usage at ${stage}:`, {
    rss: Math.round(memoryUsage.rss / 1024 / 1024) + 'MB',
    heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + 'MB',
    heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + 'MB',
    external: Math.round(memoryUsage.external / 1024 / 1024) + 'MB',
  });
}

function isValidBase64(str: string): boolean {
  // First, remove any whitespace
  str = str.trim();
  // Check if the string length is valid (multiple of 4)
  if (str.length % 4 !== 0) {
    console.log('Invalid base64 length:', str.length);
    return false;
  }
  // Check if the string contains only valid base64 characters
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(str)) {
    console.log('Invalid base64 characters detected');
    return false;
  }
  return true;
}

async function processBase64Audio(base64String: string): Promise<Uint8Array> {
  console.log('Starting base64 processing');
  console.log('Input string length:', base64String.length);
  
  // Remove data URL prefix if present
  let base64Data = base64String;
  if (base64String.includes('base64,')) {
    console.log('Data URL prefix detected, removing...');
    base64Data = base64String.split('base64,')[1];
  }

  // Clean the base64 string
  base64Data = base64Data.trim();
  console.log('Cleaned base64 length:', base64Data.length);

  if (!isValidBase64(base64Data)) {
    throw new Error('Invalid base64 string format');
  }

  const chunkSize = 256 * 1024; // Process 256KB at a time
  const totalChunks = Math.ceil(base64Data.length / chunkSize);
  console.log('Processing in chunks:', { chunkSize, totalChunks });

  const chunks: Uint8Array[] = [];
  let position = 0;
  let totalSize = 0;

  try {
    while (position < base64Data.length) {
      const chunk = base64Data.slice(position, position + chunkSize);
      
      // Add padding if necessary
      const padding = chunk.length % 4;
      const paddedChunk = padding ? 
        chunk.padEnd(chunk.length + (4 - padding), '=') : 
        chunk;

      console.log(`Processing chunk ${Math.floor(position / chunkSize) + 1}/${totalChunks}`, {
        chunkLength: chunk.length,
        paddedLength: paddedChunk.length
      });

      try {
        const binaryChunk = Uint8Array.from(atob(paddedChunk), c => c.charCodeAt(0));
        totalSize += binaryChunk.length;
        
        if (totalSize > MAX_FILE_SIZE) {
          throw new Error(`File too large: ${Math.round(totalSize / 1024 / 1024)}MB`);
        }

        chunks.push(binaryChunk);
        position += chunkSize;
        
        console.log('Chunk processed successfully', {
          position,
          totalSize: Math.round(totalSize / 1024) + 'KB'
        });
      } catch (e) {
        console.error('Error processing chunk:', {
          position,
          chunkLength: chunk.length,
          paddedLength: paddedChunk.length,
          error: e.message
        });
        throw new Error(`Failed to decode base64 chunk at position ${position}: ${e.message}`);
      }
    }

    console.log('All chunks processed successfully');
    const finalBuffer = new Uint8Array(totalSize);
    let offset = 0;
    for (const chunk of chunks) {
      finalBuffer.set(chunk, offset);
      offset += chunk.length;
    }

    console.log('Final buffer created', {
      size: Math.round(finalBuffer.length / 1024) + 'KB'
    });
    return finalBuffer;
  } catch (e) {
    console.error('Error in processBase64Audio:', e);
    throw e;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { audioData, userContext } = await req.json();
    
    if (!audioData) {
      throw new Error('No audio data provided');
    }

    console.log('Starting audio processing', {
      dataLength: audioData.length,
      hasUserContext: !!userContext
    });

    logMemoryUsage('before base64 processing');
    const audioBuffer = await processBase64Audio(audioData);
    logMemoryUsage('after base64 processing');

    // Create form data for Whisper API
    console.log('Preparing Whisper API request');
    const formData = new FormData();
    const audioBlob = new Blob([audioBuffer], { type: 'audio/mp3' });
    formData.append('file', audioBlob, 'audio.mp3');
    formData.append('model', 'whisper-1');
    logMemoryUsage('before whisper API call');

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Send to Whisper API
    console.log('Sending to Whisper API...');
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
      },
      body: formData,
    });

    if (!whisperResponse.ok) {
      const errorText = await whisperResponse.text();
      console.error('Whisper API error:', {
        status: whisperResponse.status,
        statusText: whisperResponse.statusText,
        error: errorText
      });
      throw new Error(`Whisper API error: ${whisperResponse.status} - ${errorText}`);
    }

    const transcriptionResult = await whisperResponse.json();
    logMemoryUsage('after whisper API call');

    if (!transcriptionResult.text) {
      throw new Error('No transcription text received from Whisper API');
    }

    // Generate summary with GPT
    console.log('Generating summary with GPT...');
    const configuration = new Configuration({
      apiKey: openaiApiKey,
    });
    const openai = new OpenAIApi(configuration);

    const prompt = `
      As an AI assistant specializing in ${userContext?.field || 'general'} content for ${userContext?.userType || 'users'},
      please provide a clear and structured summary of the following transcription.
      Focus on key points and organize them with appropriate headers and bullet points.
      ${userContext?.topics ? `Pay special attention to these topics: ${userContext.topics.join(', ')}` : ''}
      
      Transcription:
      ${transcriptionResult.text}
    `;

    const completion = await openai.createChatCompletion({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a professional summarizer who creates clear, well-structured summaries.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    logMemoryUsage('end');

    if (!completion.data.choices[0].message?.content) {
      throw new Error('Failed to generate summary');
    }

    return new Response(
      JSON.stringify({
        transcription: transcriptionResult.text,
        summary: completion.data.choices[0].message.content
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in transcribe-audio:', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'An unexpected error occurred'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});

