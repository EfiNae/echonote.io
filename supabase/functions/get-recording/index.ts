
import { serve } from "https://deno.land/std@0.210.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { userId } = await req.json()

    if (!userId) {
      throw new Error('Missing user ID')
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get all chunks for this user, ordered by timestamp
    const { data: chunks, error } = await supabase
      .from('temp_recordings')
      .select('chunk_data')
      .eq('user_id', userId)
      .order('timestamp', { ascending: true })

    if (error) throw error

    if (!chunks || chunks.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No recording found' }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Combine all chunks into a single base64 string
    const combinedAudio = chunks.map(chunk => chunk.chunk_data).join('')
    const audioBlob = new Uint8Array(atob(combinedAudio).split('').map(char => char.charCodeAt(0)))

    // Create a data URL from the combined audio
    const audioUrl = `data:audio/webm;base64,${btoa(String.fromCharCode(...audioBlob))}`

    return new Response(
      JSON.stringify({ audioUrl }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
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
