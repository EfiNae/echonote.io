import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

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
    const { userType, field, topics, summaryLength = 'balanced' } = userContext;

    console.log('Processing transcription request:', {
      userType,
      field,
      hasTopics: Boolean(topics),
      summaryLength,
      audioDataLength: audioData.length
    });

    let systemPrompt = `You are an AI assistant helping a ${userType} in the field of ${field}. `;
    
    // Add length-specific instructions
    switch(summaryLength) {
      case 'concise':
        systemPrompt += "Create a very brief, focused summary highlighting only the most crucial points. ";
        break;
      case 'detailed':
        systemPrompt += "Create a comprehensive, detailed summary that captures all significant points and nuances. ";
        break;
      default: // balanced
        systemPrompt += "Create a balanced summary that captures the main points while maintaining good context. ";
    }

    systemPrompt += `Based on the following transcription, create a clear and structured summary. `;
    if (topics) {
      systemPrompt += `Pay special attention to these topics: ${topics}. `;
    }

    console.log('Using system prompt with summary length:', summaryLength);

    // OpenAI API call and transcription processing
    const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer YOUR_OPENAI_API_KEY`,
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: audioData }],
      }),
    });

    const { choices } = await openaiResponse.json();
    const transcriptionText = choices[0].message.content;

    // Generate summary based on transcription
    const summaryText = await generateSummary(transcriptionText, summaryLength);

    return new Response(
      JSON.stringify({
        transcription: transcriptionText,
        summary: summaryText,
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
