
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { Configuration, OpenAIApi } from 'https://esm.sh/openai@3.2.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

function logMemoryUsage(stage: string) {
  const memoryUsage = Deno.memoryUsage();
  console.log(`Memory usage at ${stage}:`, {
    rss: Math.round(memoryUsage.rss / 1024 / 1024) + 'MB',
    heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + 'MB',
    heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + 'MB',
    external: Math.round(memoryUsage.external / 1024 / 1024) + 'MB',
  });
}

// Process base64 in smaller chunks
async function processBase64Chunks(base64String: string) {
  console.log('Starting base64 processing');
  logMemoryUsage('before chunks processing');

  const chunkSize = 512 * 1024; // Process 512KB at a time
  const chunks: Uint8Array[] = [];
  let position = 0;
  let totalSize = 0;

  while (position < base64String.length) {
    const chunk = base64String.slice(position, position + chunkSize);
    const binaryChunk = Uint8Array.from(atob(chunk), c => c.charCodeAt(0));
    totalSize += binaryChunk.length;
    
    // Check total size before processing
    if (totalSize > MAX_FILE_SIZE) {
      console.error(`File too large: ${Math.round(totalSize / 1024 / 1024)}MB`);
      throw new Error(`File too large: ${Math.round(totalSize / 1024 / 1024)}MB`);
    }

    chunks.push(binaryChunk);
    position += chunkSize;

    // Log progress
    if (position % (5 * 1024 * 1024) === 0) { // Log every 5MB
      console.log(`Processed ${Math.round(position / 1024 / 1024)}MB`);
      logMemoryUsage('chunk processing');
    }
  }

  console.log(`Total file size: ${Math.round(totalSize / 1024 / 1024)}MB`);
  logMemoryUsage('after chunks processing');

  // Combine chunks efficiently
  const finalBuffer = new Uint8Array(totalSize);
  let offset = 0;
  for (const chunk of chunks) {
    finalBuffer.set(chunk, offset);
    offset += chunk.length;
  }

  return finalBuffer;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting transcribe-audio function');
    logMemoryUsage('start');

    const { audioData, userContext } = await req.json();
    
    if (!audioData) {
      console.error('No audio data provided');
      throw new Error('No audio data provided');
    }

    console.log('User context received:', {
      userType: userContext?.userType,
      field: userContext?.field,
      hasTopics: Boolean(userContext?.topics),
      topicsCount: userContext?.topics?.length,
    });

    // Convert base64 to binary using optimized chunking
    console.log('Converting base64 to binary');
    const binaryAudio = await processBase64Chunks(audioData);
    logMemoryUsage('after base64 conversion');

    // Create form data for Whisper API
    console.log('Preparing form data for Whisper API');
    const formData = new FormData();
    const audioBlob = new Blob([binaryAudio], { type: 'audio/mpeg' });
    formData.append('file', audioBlob, 'audio.mp3');
    formData.append('model', 'whisper-1');
    logMemoryUsage('before whisper API call');

    // Send to Whisper API
    console.log('Sending request to Whisper API');
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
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
    console.log('Transcription received from Whisper');
    logMemoryUsage('after whisper API call');

    if (!transcriptionResult.text) {
      console.error('No transcription text received');
      throw new Error('No transcription text received from Whisper API');
    }

    // Generate summary with GPT
    console.log('Generating summary with GPT');
    const configuration = new Configuration({
      apiKey: Deno.env.get('OPENAI_API_KEY'),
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

    logMemoryUsage('after GPT call');

    if (!completion.data.choices[0].message?.content) {
      console.error('No summary generated by GPT');
      throw new Error('Failed to generate summary');
    }

    console.log('Summary generated successfully');
    logMemoryUsage('end');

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
