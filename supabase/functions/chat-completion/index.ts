
// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const apiKey = Deno.env.get('SUPABASE_ANON_KEY')
const supabaseUrl = Deno.env.get('SUPABASE_URL')
const openAIKey = Deno.env.get('OPENAI_API_KEY')
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

// Create a Supabase client with the service role key to bypass RLS
const adminClient = createClient(supabaseUrl!, serviceRoleKey!)
// Regular client for other operations
const supabase = createClient(supabaseUrl!, apiKey!)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Add this function to format the notes for better context
const formatNotesContext = async (noteIds: string[]): Promise<string> => {
  if (!noteIds || noteIds.length === 0) {
    return '';
  }

  try {
    // Use the admin client to bypass RLS policies
    const { data: notes, error } = await adminClient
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

// Function to safely get attached notes from either the new table or legacy field
const getAttachedNoteIds = async (chatId: string): Promise<string[]> => {
  try {
    // First try the chat_attached_notes table using direct query
    const { data: attachedNotes, error: attachedNotesError } = await supabase
      .from('chat_attached_notes')
      .select('note_id')
      .eq('chat_id', chatId);
    
    if (!attachedNotesError && attachedNotes && attachedNotes.length > 0) {
      console.log(`Found ${attachedNotes.length} notes in chat_attached_notes table`);
      return attachedNotes.map(item => item.note_id);
    }
    
    // Fallback to legacy note_ids field
    console.log('Falling back to legacy note_ids field');
    const { data: chat, error: chatError } = await supabase
      .from('brainstorming_chats')
      .select('note_ids')
      .eq('id', chatId)
      .single();
    
    if (!chatError && chat && chat.note_ids && chat.note_ids.length > 0) {
      console.log(`Found ${chat.note_ids.length} notes in legacy field`);
      return chat.note_ids;
    }
    
    return [];
  } catch (error) {
    console.error('Error getting attached note IDs:', error);
    return [];
  }
};

serve(async (req) => {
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
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // We'll use the OpenAI API key from environment variables
    // This ensures we're using the same key as used for notebook generation
    if (!openAIKey) {
      return new Response(JSON.stringify({ error: 'Missing OpenAI API key in environment' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Get noteIds from request body
    const noteIds = requestBody.noteIds || [];
    
    // Fetch the chat to get additional note IDs if available
    let uniqueNoteIds = [...noteIds];
    
    if (requestBody.chatId) {
      console.log(`Received request with chatId: ${requestBody.chatId}`);
      
      // Get note IDs from either the new table or legacy field
      const attachedNoteIds = await getAttachedNoteIds(requestBody.chatId);
      
      // Add any new note IDs to our collection
      if (attachedNoteIds.length > 0) {
        uniqueNoteIds = [...new Set([...uniqueNoteIds, ...attachedNoteIds])];
        console.log(`Combined noteIds: ${JSON.stringify(uniqueNoteIds)}`);
      }
    }
    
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

    // Call the OpenAI API with the environment variable API key
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAIKey}`,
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
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const responseData = await response.json()

    // Extract the completion text from the OpenAI response
    const output = responseData.choices[0].message.content

    // Return the completion text
    return new Response(
      JSON.stringify({ response: output }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Function error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
