
// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.23.0'

const apiKey = Deno.env.get('SUPABASE_ANON_KEY')
const supabaseUrl = Deno.env.get('SUPABASE_URL')

const supabase = createClient(supabaseUrl!, apiKey!)

// Add this function to format the notes for better context
const formatNotesContext = async (noteIds: string[]): Promise<string> => {
  if (!noteIds || noteIds.length === 0) {
    return '';
  }

  try {
    const { data: notes, error } = await supabase
      .from('notes')
      .select('title, content, summary')
      .in('id', noteIds);

    if (error) {
      console.error('Error fetching notes for context:', error);
      return '';
    }

    if (!notes || notes.length === 0) {
      return '';
    }

    // Format notes for better context
    let formattedNotes = '  IMPORTANT - USER HAS ATTACHED NOTES WITH THIS CONTENT:\n';
    formattedNotes += '  =========================================\n\n';

    notes.forEach((note, index) => {
      formattedNotes += `  NOTE ${index + 1} - Title: "${note.title}"\n\n`;
      formattedNotes += `  Content:\n${note.summary || note.content || "No content"}\n\n`;
    });

    formattedNotes += '  =========================================\n';
    
    console.log(`Note context included (first 100 chars): ${formattedNotes.substring(0, 100)}...`);
    return formattedNotes;
  } catch (error) {
    console.error('Error formatting notes context:', error);
    return '';
  }
};

Deno.serve(async (req) => {
  // Handle CORS pre-flight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const requestBody = await req.json()

    console.log('requestBody', requestBody)

    // Extract data from the request body
    const { messages } = requestBody

    if (!messages) {
      return new Response(JSON.stringify({ error: 'Missing messages in the request body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Get openAI key from request header
    const openaiKey = req.headers.get('Authorization')?.replace('Bearer ', '')

    if (!openaiKey) {
      return new Response(JSON.stringify({ error: 'Missing OpenAI key in the request header' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Get noteIds from request body
    const noteIds = requestBody.noteIds || [];
    
    // Fetch the chat to get additional note IDs if available
    if (requestBody.chatId) {
      console.log(`Received request with chatId: ${requestBody.chatId}`);
      
      // Try to get note IDs from the chat_attached_notes table
      const { data: attachedNotes, error: attachedNotesError } = await supabase
        .from('chat_attached_notes')
        .select('note_id')
        .eq('chat_id', requestBody.chatId);
      
      if (!attachedNotesError && attachedNotes && attachedNotes.length > 0) {
        const attachedNoteIds = attachedNotes.map(item => item.note_id);
        noteIds.push(...attachedNoteIds);
        console.log(`Received noteIds from attached_notes: ${JSON.stringify([...new Set(noteIds)])}`);
      } else {
        // Fallback to legacy note_ids field
        const { data: chat, error: chatError } = await supabase
          .from('brainstorming_chats')
          .select('note_ids')
          .eq('id', requestBody.chatId)
          .single();
        
        if (!chatError && chat && chat.note_ids && chat.note_ids.length > 0) {
          noteIds.push(...chat.note_ids);
          console.log(`Received noteIds from legacy field: ${JSON.stringify([...new Set(noteIds)])}`);
        }
      }
    }
    
    // Remove duplicates
    const uniqueNoteIds = [...new Set(noteIds)];
    
    // Format and fetch notes content
    let noteContext = '';
    if (uniqueNoteIds.length > 0) {
      console.log(`Fetching ${uniqueNoteIds.length} notes content from database...`);
      noteContext = await formatNotesContext(uniqueNoteIds);
    }

    // Include the system prompt
    const systemPrompt = {
      role: 'system',
      content: `You are an assistant helping brainstorm ideas. Focus on answering the user's questions and providing helpful and creative insights. Be concise and to the point.`,
    }

    // Add note context to the messages if available
    if (noteContext) {
      console.log('Added note context to API messages');
      const systemMessage = messages.find(msg => msg.role === 'system');
      if (systemMessage) {
        systemMessage.content += `\n${noteContext}`;
      } else {
        messages.unshift({
          role: 'system',
          content: noteContext
        });
      }
    }

    // Add the system prompt to the beginning of the messages array
    messages.unshift(systemPrompt)

    // Call the OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages,
        stream: false,
      }),
    })

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, response.statusText)
      const errorDetails = await response.text()
      console.error('OpenAI API error details:', errorDetails)
      return new Response(JSON.stringify({ error: 'Failed to call OpenAI API', details: errorDetails }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const responseData = await response.json()

    // Extract the completion text from the OpenAI response
    const completionText = responseData.choices[0].message.content

    // Return the completion text
    return new Response(JSON.stringify({ output: completionText }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Function error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})
