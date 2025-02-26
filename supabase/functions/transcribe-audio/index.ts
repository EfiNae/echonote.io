
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');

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
    console.log('Starting transcribe-audio function');
    const { audioData, userContext } = await req.json();
    
    if (!audioData) {
      console.error('No audio data provided');
      throw new Error('No audio data provided');
    }

    console.log('User context:', JSON.stringify(userContext));
    console.log('Audio data length:', audioData.length);

    // Convert base64 to binary
    let binaryAudio;
    try {
      binaryAudio = Uint8Array.from(atob(audioData), c => c.charCodeAt(0));
      console.log('Successfully converted base64 to binary, size:', binaryAudio.length);
    } catch (error) {
      console.error('Error converting base64 to binary:', error);
      throw new Error('Invalid audio data format');
    }

    // Create form data for Whisper API
    const formData = new FormData();
    const audioBlob = new Blob([binaryAudio], { type: 'audio/mp3' });
    formData.append('file', audioBlob, 'audio.mp3');
    formData.append('model', 'whisper-1');
    
    console.log('Sending audio to Whisper API...');

    // Get transcription from Whisper API
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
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

    // Generate system prompt based on user context
    const systemPrompt = `You are a professional note summarizer for a ${userContext?.userType || 'user'} in the field of ${userContext?.field || 'general studies'}. 
    Focus on key points related to ${userContext?.topics?.join(', ') || 'relevant topics'}. 
    Create a clear, structured summary that highlights the main ideas and action items.`;

    console.log('Generating summary with system prompt:', systemPrompt);

    // Get summary using GPT API
    const gptResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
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
    console.log('Summary generated successfully');

    const summary = gptResult.choices[0].message.content;
    console.log('Summary:', summary);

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
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
