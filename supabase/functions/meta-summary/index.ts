
// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from './utils/corsHeaders.ts'
import { adminClient } from './utils/supabaseClient.ts'
import { getSystemPrompt } from './utils/promptService.ts'
import { generateMetaSummary } from './services/openaiService.ts'

serve(async (req) => {
  // Handle CORS pre-flight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { noteIds, title } = await req.json()
    
    if (!noteIds || !Array.isArray(noteIds) || noteIds.length === 0 || noteIds.length > 3) {
      return new Response(
        JSON.stringify({ error: 'You must provide between 1 and 3 note IDs' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get user ID from JWT
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing Authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await adminClient.auth.getUser(token)
    
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token or user not found' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = user.id

    console.log(`Generating meta-summary for user ${userId} with notes: ${noteIds.join(', ')}`)

    // Fetch notes data
    const { data: notes, error: notesError } = await adminClient
      .from('notes')
      .select('id, title, summary, content')
      .in('id', noteIds)
      .eq('user_id', userId)

    if (notesError) {
      console.error('Error fetching notes:', notesError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch notes' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!notes || notes.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No valid notes found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Found ${notes.length} notes for meta-summary`)

    // Get system prompt for meta-summary generation
    const systemPrompt = await getSystemPrompt('meta-summary')

    // Generate meta-summary using OpenAI
    const metaSummaryContent = await generateMetaSummary(systemPrompt, notes)
    
    if (!metaSummaryContent) {
      return new Response(
        JSON.stringify({ error: 'Failed to generate meta-summary' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate title if not provided
    const metaSummaryTitle = title || `Meta-Summary of ${notes.map(n => n.title).join(', ')}`.substring(0, 100)

    // Store meta-summary in database
    const { data: metaSummary, error: insertError } = await adminClient
      .from('meta_summaries')
      .insert({
        user_id: userId,
        title: metaSummaryTitle,
        summaries_included: noteIds,
        content: metaSummaryContent
      })
      .select('id, title, content, summaries_included, created_at')
      .single()

    if (insertError) {
      console.error('Error inserting meta-summary:', insertError)
      return new Response(
        JSON.stringify({ error: 'Failed to save meta-summary' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify(metaSummary),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Function error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
