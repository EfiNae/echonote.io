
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

async function processBase64Audio(base64String: string): Promise<Uint8Array> {
  console.log('Starting base64 processing');
  
  try {
    // Check if the base64 string starts with a data URL prefix
    if (base64String.includes(';base64,')) {
      console.log('Data URL prefix detected, removing...');
      const parts = base64String.split(';base64,');
      if (parts.length !== 2) {
        throw new Error('Invalid base64 data URL format');
      }
      base64String = parts[1];
    }

    // Clean up any whitespace or line breaks
    base64String = base64String.replace(/[\n\r\s]/g, '');
    
    console.log('Base64 string length:', base64String.length);
    console.log('Base64 sample (first 100 chars):', base64String.substring(0, 100));

    // Ensure proper padding
    const padding = base64String.length % 4;
    if (padding) {
      base64String = base64String.padEnd(base64String.length + (4 - padding), '=');
    }

    // Process in smaller chunks to avoid memory issues
    const chunkSize = 16384; // 16KB chunks
    const totalChunks = Math.ceil(base64String.length / chunkSize);
    console.log(`Processing base64 in ${totalChunks} chunks`);

    const chunks: Uint8Array[] = [];
    let totalSize = 0;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, base64String.length);
      const chunk = base64String.slice(start, end);
      
      try {
        const binaryChunk = atob(chunk);
        const bytes = new Uint8Array(binaryChunk.length);
        for (let j = 0; j < binaryChunk.length; j++) {
          bytes[j] = binaryChunk.charCodeAt(j);
        }
        
        totalSize += bytes.length;
        if (totalSize > MAX_FILE_SIZE) {
          throw new Error(`File too large: ${Math.round(totalSize / 1024 / 1024)}MB`);
        }
        
        chunks.push(bytes);
        console.log(`Processed chunk ${i + 1}/${totalChunks}, size: ${bytes.length} bytes`);
      } catch (e) {
        console.error(`Error processing chunk ${i + 1}:`, e);
        console.log('Problematic chunk sample:', chunk.substring(0, 100));
        throw new Error(`Failed to decode base64 chunk ${i + 1}: ${e.message}`);
      }
    }

    const result = new Uint8Array(totalSize);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }

    console.log('Base64 processing complete', {
      totalSize: `${Math.round(totalSize / 1024 / 1024)}MB`,
      chunks: chunks.length
    });

    return result;
  } catch (error) {
    console.error('Error in processBase64Audio:', error);
    throw error;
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

    console.log('Starting transcription process');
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
      model: 'gpt-4o-mini',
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
