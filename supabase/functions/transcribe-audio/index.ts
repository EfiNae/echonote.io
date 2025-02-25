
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

    // Convert base64 to binary
    const binaryString = atob(audioData);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Create a Blob from the binary data
    const audioBlob = new Blob([bytes], { type: 'audio/webm' });

    // Prepare form data for Whisper API
    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-1');

    // Get transcription from Whisper API
    const transcriptionResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: formData,
    });

    if (!transcriptionResponse.ok) {
      throw new Error('Failed to transcribe audio');
    }

    const { text: transcription } = await transcriptionResponse.json();

    // Generate note summary using GPT
    const completion = await fetch('https://api.openai.com/v1/chat/completions', {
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
            content: `You are a note-taking assistant. The user is a ${userContext?.userType || 'professional'} 
                     in the field of ${userContext?.field || 'general topics'}. 
                     Create a well-structured summary of the transcription.`
          },
          {
            role: 'user',
            content: transcription
          }
        ],
      }),
    });

    if (!completion.ok) {
      throw new Error('Failed to generate summary');
    }

    const summary = await completion.json();
    const noteContent = summary.choices[0].message.content;

    // Insert note into database
    const { data: noteData, error: noteError } = await supabase
      .from('notes')
      .insert([
        {
          title: transcription.slice(0, 50) + '...',
          content: noteContent,
          summary: transcription,
          user_id: req.headers.get('x-user-id'),
          type: 'audio',
        }
      ])
      .select()
      .single();

    if (noteError) throw noteError;

    return new Response(
      JSON.stringify({ success: true, note: noteData }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
