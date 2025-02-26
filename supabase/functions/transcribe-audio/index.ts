
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { audioData, userContext } = await req.json();

    if (!audioData) {
      throw new Error('No audio data provided');
    }

    // Process audio in chunks to prevent memory issues
    const binaryAudio = processBase64Chunks(audioData);

    // Transcribe audio using Whisper API
    const transcription = await transcribeAudio(binaryAudio);
    console.log('Transcription completed successfully');

    // Generate context-aware summary
    const summary = await generateSummary(transcription, userContext);
    console.log('Summary generated successfully');

    return new Response(
      JSON.stringify({ transcription, summary }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in transcribe-audio function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

function processBase64Chunks(base64String: string, chunkSize = 32768) {
  const chunks: Uint8Array[] = [];
  let position = 0;
  
  while (position < base64String.length) {
    const chunk = base64String.slice(position, position + chunkSize);
    const binaryChunk = atob(chunk);
    const bytes = new Uint8Array(binaryChunk.length);
    
    for (let i = 0; i < binaryChunk.length; i++) {
      bytes[i] = binaryChunk.charCodeAt(i);
    }
    
    chunks.push(bytes);
    position += chunkSize;
  }

  const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;

  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }

  return result;
}

async function transcribeAudio(binaryAudio: Uint8Array): Promise<string> {
  const formData = new FormData();
  const blob = new Blob([binaryAudio], { type: 'audio/webm' });
  formData.append('file', blob, 'audio.webm');
  formData.append('model', 'whisper-1');

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Whisper API error: ${await response.text()}`);
  }

  const result = await response.json();
  return result.text;
}

async function generateSummary(transcription: string, userContext: any): Promise<string> {
  // Create base prompt based on user type
  const basePrompt = userContext.userType === 'student' 
    ? "You are an expert academic note-taker specializing in creating clear, structured summaries of lectures and academic content."
    : "You are an expert business analyst specializing in creating actionable summaries of meetings and professional discussions.";

  // Create context-specific prompt using user profile information
  const contextPrompt = `Focus on content related to ${userContext.field}. Pay special attention to topics involving ${userContext.topics}. ${
    userContext.ai_preferences 
      ? `The user wants you to: ${userContext.ai_preferences.join('. ')}.` 
      : ''
  }`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { 
          role: 'system', 
          content: `${basePrompt}\n\n${contextPrompt}`
        },
        {
          role: 'user',
          content: `Please provide a structured summary of the following transcription, highlighting key points and maintaining context based on my field and interests:\n\n${transcription}`
        }
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${await response.text()}`);
  }

  const result = await response.json();
  return result.choices[0].message.content;
}
