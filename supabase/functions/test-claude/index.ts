import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { getClaudeChatCompletion } from '../chat-completion/services/claudeService.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('Testing Claude API...')

    // Simple test message
    const testMessages = [
      {
        role: 'system',
        content: 'You are a helpful AI assistant.'
      },
      {
        role: 'user',
        content: 'Say hello and tell me what AI model you are.'
      }
    ]

    const response = await getClaudeChatCompletion(testMessages)

    return new Response(
      JSON.stringify({
        success: true,
        response,
        message: 'Claude API is working!'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error testing Claude API:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
