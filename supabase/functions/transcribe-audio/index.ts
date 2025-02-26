
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { audioData, userContext } = await req.json()

    if (!audioData) {
      throw new Error('No audio data provided')
    }

    // Convert base64 to binary
    const binaryAudio = Uint8Array.from(atob(audioData), c => c.charCodeAt(0))
    
    // Create audio blob for Whisper API
    const formData = new FormData()
    formData.append('file', new Blob([binaryAudio], { type: 'audio/mp4' }), 'audio.mp4')
    formData.append('model', 'whisper-1')

    // Transcribe audio using Whisper API
    const transcriptionResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: formData,
    })

    if (!transcriptionResponse.ok) {
      throw new Error(`OpenAI API error: ${await transcriptionResponse.text()}`)
    }

    const { text: transcription } = await transcriptionResponse.json()

    // Generate summary using ChatGPT
    const systemPrompt = userContext.userType === 'student' 
      ? `You are an expert note-taker for ${userContext.field} students. Create a clear, organized summary with key points, definitions, and important concepts.`
      : `You are an expert meeting summarizer for ${userContext.field} professionals. Create a concise summary with action items, key decisions, and important discussion points.`;

    const summaryResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Please summarize this transcription:\n\n${transcription}` }
        ],
      }),
    })

    if (!summaryResponse.ok) {
      throw new Error(`OpenAI API error: ${await summaryResponse.text()}`)
    }

    const summaryData = await summaryResponse.json()
    const summary = summaryData.choices[0].message.content

    // Store the note in Supabase
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { error: insertError } = await supabase
      .from('notes')
      .insert([
        {
          title: `Note from ${new Date().toLocaleDateString()}`,
          content: transcription,
          summary: summary,
          created_by: userContext.userId,
        }
      ])

    if (insertError) throw insertError

    return new Response(
      JSON.stringify({ success: true, transcription, summary }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
