
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const startTime = Date.now();

    console.log('Processing transcription request:', {
      userType: userContext?.user_type,
      field: userContext?.field,
      hasTopics: Boolean(userContext?.topics),
      summaryLength: userContext?.summaryLength || 'balanced',
      audioDataSize: audioData.length,
      timestamp: new Date().toISOString()
    });

    if (!audioData) {
      throw new Error('No audio data provided');
    }

    // First get the transcription from Whisper
    const formData = new FormData();
    const blob = new Blob([Uint8Array.from(atob(audioData), c => c.charCodeAt(0))], { type: 'audio/mp3' });
    formData.append('file', blob, 'audio.mp3');
    formData.append('model', 'whisper-1');
    formData.append('response_format', 'json');

    console.log('Sending audio to Whisper API...', {
      blobSize: blob.size,
      timestamp: new Date().toISOString()
    });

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
      preview: transcription.substring(0, 100) + '...',
      processingTime: `${(Date.now() - startTime) / 1000}s`,
      timestamp: new Date().toISOString()
    });

    // Build a detailed system prompt based on user context
    let systemPrompt = `You are a professional summarizer helping a ${userContext?.user_type || 'user'} `;
    
    if (userContext?.field) {
      systemPrompt += `in the field of ${userContext.field}. `;
    }

    // Add specific instructions based on summary length
    switch(userContext?.summaryLength) {
      case 'concise':
        systemPrompt += "Create a very focused and brief summary that captures only the most essential points. Use bullet points for key takeaways and keep explanations minimal. ";
        break;
      case 'detailed':
        systemPrompt += "Create a comprehensive and thorough summary that includes all significant points, supporting details, and nuanced explanations. Use clear headings and detailed bullet points to organize the information hierarchically. ";
        break;
      default: // balanced
        systemPrompt += "Create a well-balanced summary that captures main points and important context. Use a mix of overview sections and specific details, organized with clear headings and concise bullet points. ";
    }

    if (userContext?.topics) {
      systemPrompt += `Pay special attention to these topics: ${userContext.topics}. `;
    }

    if (userContext?.ai_preferences) {
      systemPrompt += `Focus on these aspects: ${userContext.ai_preferences.join(', ')}. `;
    }

    systemPrompt += "Format the summary with clear headings, bullet points for key information, and maintain a professional tone. For important quotes or data, include them in a structured way.";

    console.log('Sending to GPT for summarization:', {
      systemPromptLength: systemPrompt.length,
      transcriptionLength: transcription.length,
      summaryLength: userContext?.summaryLength,
      timestamp: new Date().toISOString()
    });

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
          { role: 'user', content: `Please summarize this transcription with clear sections and bullet points: ${transcription}` }
        ],
        max_tokens: 1000,
        temperature: 0.7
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
      responseTokens: openaiData.usage?.total_tokens,
      totalProcessingTime: `${(Date.now() - startTime) / 1000}s`,
      timestamp: new Date().toISOString()
    });

    return new Response(
      JSON.stringify({
        transcription,
        summary
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in transcribe-audio function:', error, {
      timestamp: new Date().toISOString()
    });
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
