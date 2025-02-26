
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const PROFESSIONAL_PROMPT = `You are an AI assistant specializing in summarizing professional meetings. Your task is to extract the most relevant details from the following meeting transcript and provide a well-structured summary that professionals can refer to later. Follow these key points:

Identify the Meeting Objective: What was the main goal of this discussion?
Summarize Key Decisions & Agreements: Capture the most critical decisions made.
List Action Items & Responsibilities: Clearly define what tasks need to be completed, who is responsible, and any deadlines.
Highlight Challenges & Resolutions: If any issues were discussed, include how they were addressed.
Include KPIs & Performance Metrics (If Relevant): If the discussion included numbers, results, or key data points, summarize them concisely.
Keep It Clear & Concise: The summary should be structured, actionable, and easy to reference later.`;

const STUDENT_PROMPT = `You are an AI assistant specialized in summarizing lectures and study material. Your goal is to extract key learning points and structure them into a clear, well-organized summary. Follow these instructions:

Identify the Main Topic: What subject or concept was covered in this lecture?
Break Down Key Concepts & Definitions: Provide clear explanations of important terms and theories.
List Important Formulas or Equations (If Applicable): If the lecture contains mathematical or technical content, include relevant formulas and their uses.
Summarize Professor's Key Takeaways: What were the most important insights or lessons emphasized?
Provide Study-Friendly Structure: Organize the summary using bullet points, short paragraphs, or numbered lists to make it easy for students to review.
Focus on Retaining Educational Value: Avoid unnecessary details and focus on what will help the student understand and remember the content efficiently.`;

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
    if (!audioData) throw new Error('No audio data provided');

    // First, transcribe the audio using Whisper
    const formData = new FormData();
    const audioBlob = new Blob([Uint8Array.from(atob(audioData), c => c.charCodeAt(0))], { type: 'audio/mp4' });
    formData.append('file', audioBlob, 'audio.mp4');
    formData.append('model', 'whisper-1');

    console.log('Sending audio to Whisper API...');
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: formData,
    });

    if (!whisperResponse.ok) {
      throw new Error(`Whisper API error: ${await whisperResponse.text()}`);
    }

    const { text: transcription } = await whisperResponse.json();
    console.log('Transcription received:', transcription);

    // Prepare the context-aware prompt
    const basePrompt = userContext.userType === 'student' ? STUDENT_PROMPT : PROFESSIONAL_PROMPT;
    const userSpecificContext = `
    User Context:
    Role: ${userContext.userType}
    Field: ${userContext.field}
    Topics: ${userContext.topics}
    AI Preferences: ${userContext.ai_preferences?.join(', ')}
    
    Please analyze and summarize the following transcript with this context in mind:
    `;

    const fullPrompt = `${basePrompt}\n\n${userSpecificContext}`;

    // Send to GPT-4o-mini for summarization
    console.log('Sending to GPT for summarization...');
    const gptResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: fullPrompt },
          { role: 'user', content: transcription }
        ],
      }),
    });

    if (!gptResponse.ok) {
      throw new Error(`GPT API error: ${await gptResponse.text()}`);
    }

    const gptResult = await gptResponse.json();
    const summary = gptResult.choices[0].message.content;

    console.log('Summary generated successfully');
    
    return new Response(
      JSON.stringify({
        transcription,
        summary,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
