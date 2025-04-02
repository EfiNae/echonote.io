
// deno-lint-ignore-file no-explicit-any
import { adminClient } from '../utils/supabaseClient.ts'
import { corsHeaders } from '../utils/corsHeaders.ts'
import { getChatCompletion } from '../services/openaiService.ts'

export async function handleChatCompletion(req: Request): Promise<Response> {
  // Parse request body
  const { messages, chatId, noteIds, isFirstMessage, contextAlreadySent } = await req.json()

  try {
    console.log(`Chat completion request received for chat ${chatId || 'undefined'}`)
    console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`)
    
    // Get the user context and system prompts
    let messagesToSend = [...messages]
    
    // Only get notes content and user context if this is the first message or we explicitly need to send context
    if (chatId && (isFirstMessage || !contextAlreadySent)) {
      console.log('Preparing to add user context and notes to the prompt')
      
      // Add user context from profile if available
      let userContext = ''
      
      // Extract user ID from authorization header
      const authHeader = req.headers.get('Authorization')
      if (authHeader) {
        try {
          const token = authHeader.replace('Bearer ', '')
          const { data: { user } } = await adminClient.auth.getUser(token)
          
          if (user) {
            console.log(`Found user profile for user ${user.id}`)
            
            // Get user profile context
            const { data: profile, error: profileError } = await adminClient
              .from('profiles')
              .select('user_context, field, topics, user_type')
              .eq('id', user.id)
              .single()
            
            if (!profileError && profile) {
              userContext = `
                User Context: ${profile.user_context || ''}
                Field: ${profile.field || ''}
                Topics: ${profile.topics || ''}
                User Type: ${profile.user_type || ''}
              `.trim()
              
              console.log('Added user context to prompt')
            }
          }
        } catch (error) {
          console.error('Error getting user context:', error)
          // Continue without user context
        }
      }
      
      // If user context was found, add it as a system message at the beginning
      if (userContext) {
        messagesToSend.unshift({
          role: 'system',
          content: userContext
        })
      }
      
      // If we have noteIds, fetch content from those notes to include
      if (noteIds && noteIds.length > 0) {
        try {
          console.log(`Fetching content for ${noteIds.length} notes`)
          const { data: notes, error: notesError } = await adminClient
            .from('notes')
            .select('id, title, summary, content')
            .in('id', noteIds)
          
          if (!notesError && notes && notes.length > 0) {
            let notesContext = 'Context from attached notes:\n\n'
            
            notes.forEach((note) => {
              notesContext += `
                NOTE TITLE: ${note.title}
                NOTE CONTENT: ${note.summary || note.content || 'No content available'}
                -------------------
              `.trim() + '\n\n'
            })
            
            // Add notes context as a system message at the beginning
            messagesToSend.unshift({
              role: 'system',
              content: notesContext.trim()
            })
            
            console.log(`Added content from ${notes.length} notes to prompt`)
          }
        } catch (error) {
          console.error('Error fetching notes:', error)
          // Continue without notes context
        }
      }
      
      // Check for meta-summaries attached to this chat
      try {
        console.log('Checking for attached meta-summaries')
        const { data: metaSummaryLinks, error: linkError } = await adminClient
          .from('chat_attached_meta_summaries')
          .select('meta_summary_id')
          .eq('chat_id', chatId)
        
        if (!linkError && metaSummaryLinks && metaSummaryLinks.length > 0) {
          const metaSummaryIds = metaSummaryLinks.map(link => link.meta_summary_id)
          
          console.log(`Fetching content for ${metaSummaryIds.length} meta-summaries`)
          const { data: metaSummaries, error: metaSummariesError } = await adminClient
            .from('meta_summaries')
            .select('id, title, content')
            .in('id', metaSummaryIds)
          
          if (!metaSummariesError && metaSummaries && metaSummaries.length > 0) {
            let metaSummaryContext = 'Context from attached meta-summaries:\n\n'
            
            metaSummaries.forEach((ms) => {
              metaSummaryContext += `
                META-SUMMARY TITLE: ${ms.title}
                META-SUMMARY CONTENT: ${ms.content || 'No content available'}
                -------------------
              `.trim() + '\n\n'
            })
            
            // Add meta-summaries context as a system message at the beginning
            messagesToSend.unshift({
              role: 'system',
              content: metaSummaryContext.trim()
            })
            
            console.log(`Added content from ${metaSummaries.length} meta-summaries to prompt`)
          }
        }
      } catch (error) {
        console.error('Error fetching meta-summaries:', error)
        // Continue without meta-summary context
      }
      
      // Add a system prompt from the database
      try {
        const { data: systemPrompt, error: promptError } = await adminClient
          .from('system_prompts')
          .select('content')
          .eq('id', 'brainstorming')
          .single()
        
        if (!promptError && systemPrompt) {
          messagesToSend.unshift({
            role: 'system',
            content: systemPrompt.content
          })
          
          console.log('Added system prompt to messages')
        }
      } catch (error) {
        console.error('Error fetching system prompt:', error)
        // Continue without system prompt
      }
    } else {
      console.log('Skipping context as it has already been sent or not needed')
    }
    
    // Call OpenAI API
    console.log(`Sending ${messagesToSend.length} messages to OpenAI API`)
    const response = await getChatCompletion(messagesToSend)
    
    // Return the response
    return new Response(
      JSON.stringify({ response }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in chat completion handler:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}
