
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { audioData, userContext } = await req.json()
    
    console.log('Received request with context:', {
      userType: userContext?.userType,
      field: userContext?.field,
      hasTopics: Boolean(userContext?.topics),
      audioDataLength: audioData?.length
    })

    if (!audioData) {
      throw new Error('No audio data provided')
    }

    // Clean up the base64 string
    const base64Clean = audioData.replace(/[\n\r\s]/g, '')
    
    // Log the first and last 100 characters of the cleaned base64 string
    console.log('Cleaned base64 string:', {
      length: base64Clean.length,
      start: base64Clean.substring(0, 100),
      end: base64Clean.substring(base64Clean.length - 100)
    })

    // Add padding if necessary
    const padding = base64Clean.length % 4
    const paddedBase64 = padding ? 
      base64Clean.padEnd(base64Clean.length + (4 - padding), '=') : 
      base64Clean

    // Test base64 decoding
    try {
      const decodedSize = atob(paddedBase64).length
      console.log('Successfully converted base64 to binary, size:', decodedSize)
    } catch (e) {
      console.error('Base64 decoding error:', e)
      throw new Error(`Invalid base64 encoding: ${e.message}`)
    }

    // Prepare form data for OpenAI
    const formData = new FormData()
    const blob = new Blob([Uint8Array.from(atob(paddedBase64), c => c.charCodeAt(0))], { type: 'audio/mp3' })
    formData.append('file', blob, 'audio.mp3')
    formData.append('model', 'whisper-1')

    console.log('Sending request to OpenAI')
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: formData
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('OpenAI API error:', error)
      throw new Error(`OpenAI API error: ${error}`)
    }

    const transcriptionResult = await response.json()
    
    if (!transcriptionResult.text) {
      throw new Error('No transcription received from OpenAI')
    }

    console.log('Transcription received, generating summary')
    
    // Process topics from userContext
    let topicsString = '';
    if (userContext?.topics) {
      // Check if topics is an array or a string
      if (Array.isArray(userContext.topics)) {
        topicsString = userContext.topics.join(', ');
      } else if (typeof userContext.topics === 'string') {
        topicsString = userContext.topics;
      }
    }
    
    // Generate summary using GPT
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
            content: `You are an AI assistant specializing in ${userContext?.field || 'general'} content for ${userContext?.userType || 'users'}. 
                     Create a clear and structured summary of the transcription.
                     ${topicsString ? `Pay special attention to these topics: ${topicsString}` : ''}`
          },
          { 
            role: 'user', 
            content: `Please summarize the following transcription:\n\n${transcriptionResult.text}` 
          }
        ]
      })
    })

    if (!completion.ok) {
      const error = await completion.text()
      console.error('OpenAI API error (summary):', error)
      throw new Error(`OpenAI summary error: ${error}`)
    }

    const summary = await completion.json()
    console.log('Summary generated successfully')

    return new Response(
      JSON.stringify({
        transcription: transcriptionResult.text,
        summary: summary.choices[0].message.content
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in transcribe-audio:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
