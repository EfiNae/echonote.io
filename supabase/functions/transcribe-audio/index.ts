
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function generatePrompt(userContext: any) {
  const basePrompt = `You are a professional note summarizer. Given the following transcription from a ${userContext.userType === 'student' ? 'lecture' : 'meeting'}, create a concise and well-structured summary.`;
  
  const contextPrompt = `Context: The ${userContext.userType === 'student' ? 'lecture' : 'meeting'} is related to ${userContext.field} and typically covers topics like ${userContext.topics?.join(', ') || 'various subjects'}.`;
  
  const formatPrompt = `Please structure the summary to be clear and actionable, with key points and any important follow-up items.`;
  
  return `${basePrompt}\n\n${contextPrompt}\n\n${formatPrompt}`;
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

    console.log('Processing audio for user type:', userContext.userType);
    console.log('Field:', userContext.field);
    
    // Convert base64 to binary
    const binaryAudio = Uint8Array.from(atob(audioData), c => c.charCodeAt(0));
    
    // Create form data for Whisper API
    const formData = new FormData();
    const audioBlob = new Blob([binaryAudio], { type: 'audio/mp3' });
    formData.append('file', audioBlob, 'audio.mp3');
    formData.append('model', 'whisper-1');

    console.log('Sending audio to Whisper API...');
    
    // Send to Whisper API
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: formData,
    });

    if (!whisperResponse.ok) {
      const errorText = await whisperResponse.text();
      console.error('Whisper API error:', errorText);
      throw new Error(`Whisper API error: ${errorText}`);
    }

    const { text: transcription } = await whisperResponse.json();
    console.log('Transcription received:', transcription);
    console.log('Generating summary...');

    // Generate summary using GPT-4o-mini
    const prompt = generatePrompt(userContext);
    
    const gptResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: transcription }
        ],
        temperature: 0.7,
        max_tokens: 500
      }),
    });

    if (!gptResponse.ok) {
      const errorText = await gptResponse.text();
      console.error('GPT API error:', errorText);
      throw new Error(`GPT API error: ${errorText}`);
    }

    const gptResult = await gptResponse.json();
    console.log('GPT response received');
    const summary = gptResult.choices[0].message.content;

    console.log('Summary generated successfully');
    console.log('Summary:', summary);

    return new Response(
      JSON.stringify({ transcription, summary }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error processing audio:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

