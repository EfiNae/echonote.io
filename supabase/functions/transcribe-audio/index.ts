
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { audioData, userContext } = await req.json();

    console.log('Processing transcription request:', {
      userType: userContext?.user_type,
      field: userContext?.field,
      hasTopics: Boolean(userContext?.topics),
      summaryLength: userContext?.summaryLength || 'balanced'
    });

    if (!audioData) {
      throw new Error('No audio data provided');
    }

    // First get the transcription from Whisper
    const formData = new FormData();
    const blob = new Blob([Uint8Array.from(atob(audioData), c => c.charCodeAt(0))], { type: 'audio/mp3' });
    formData.append('file', blob, 'audio.mp3');
    formData.append('model', 'whisper-1');

    console.log('Sending audio to Whisper API...');
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: formData
    });

    if (!whisperResponse.ok) {
      const error = await whisperResponse.text();
      console.error('Whisper API error:', error);
      throw new Error(`Whisper API error: ${error}`);
    }

    const { text: transcription } = await whisperResponse.json();
    console.log('Transcription received:', {
      length: transcription.length,
      preview: transcription.substring(0, 100) + '...'
    });

    // Generate system prompt based on user context
    let systemPrompt = `You are an AI assistant helping a ${userContext?.user_type || 'user'} `;
    if (userContext?.field) {
      systemPrompt += `in the field of ${userContext.field}. `;
    }
    
    // Add length-specific instructions
    switch(userContext?.summaryLength) {
      case 'concise':
        systemPrompt += "Create a very brief, focused summary highlighting only the most crucial points. ";
        break;
      case 'detailed':
        systemPrompt += "Create a comprehensive, detailed summary that captures all significant points and nuances. ";
        break;
      default: // balanced
        systemPrompt += "Create a balanced summary that captures the main points while maintaining good context. ";
    }

    if (userContext?.topics) {
      systemPrompt += `Pay special attention to these topics: ${userContext.topics}. `;
    }

    console.log('Using system prompt:', systemPrompt);

    // Now get the summary from GPT
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Please summarize this transcription: ${transcription}` }
        ],
      })
    });

    if (!openaiResponse.ok) {
      const error = await openaiResponse.text();
      console.error('OpenAI API error:', error);
      throw new Error(`OpenAI API error: ${error}`);
    }

    const openaiData = await openaiResponse.json();
    const summary = openaiData.choices[0]?.message?.content;

    if (!summary) {
      throw new Error('No summary generated from OpenAI');
    }

    console.log('Summary generated successfully:', {
      summaryLength: summary.length,
      responseTokens: openaiData.usage?.total_tokens
    });

    return new Response(
      JSON.stringify({
        transcription,
        summary
      }),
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
