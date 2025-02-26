
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'
import OpenAI from 'https://deno.land/x/openai@v4.20.1/mod.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { audioData, userContext } = await req.json()

    if (!audioData) {
      throw new Error('Missing audio data')
    }

    // Initialize OpenAI client
    const openai = new OpenAI({
      apiKey: Deno.env.get('OPENAI_API_KEY') ?? '',
    })

    // Convert base64 to Uint8Array for OpenAI API
    const audioBuffer = Uint8Array.from(atob(audioData), c => c.charCodeAt(0))

    // Create a blob from the buffer
    const audioBlob = new Blob([audioBuffer], { type: 'audio/webm' })

    // Transcribe the audio
    const transcriptionResponse = await openai.audio.transcriptions.create({
      file: audioBlob,
      model: "whisper-1",
    })

    if (!transcriptionResponse.text) {
      throw new Error('Failed to transcribe audio')
    }

    // Generate a summary using GPT-4
    const prompt = `You are an expert at summarizing content for ${userContext?.userType || 'users'} in the field of ${userContext?.field || 'general topics'}. 
    Please provide a concise summary of the following text in bullet points: ${transcriptionResponse.text}`

    const summaryResponse = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
    })

    const summary = summaryResponse.choices[0]?.message?.content || ''

    // Save to Supabase
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { error } = await supabase
      .from('notes')
      .insert({
        title: `Recording ${new Date().toLocaleString()}`,
        content: transcriptionResponse.text,
        summary: summary,
        type: 'recording',
      })

    if (error) throw error

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error.message)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
