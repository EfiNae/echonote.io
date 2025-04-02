// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const apiKey = Deno.env.get('SUPABASE_ANON_KEY')
const supabaseUrl = Deno.env.get('SUPABASE_URL')
const openAIKey = Deno.env.get('OPENAI_API_KEY')
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

// Create a Supabase client with the service role key to bypass RLS
const adminClient = createClient(supabaseUrl!, serviceRoleKey!)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Add this function to format the notes for better context
const formatNotesContext = async (noteIds: string[], isFirstMessage: boolean = false): Promise<string> => {
  if (!noteIds || noteIds.length === 0) {
    return '';
  }

  try {
    console.log(`Formatting notes context for ${noteIds.length} notes. isFirstMessage: ${isFirstMessage}`);
    
    // Use the admin client to bypass RLS policies
    const { data: notes, error } = await adminClient
      .from('notes')
      .select('id, title, content, summary')
      .in('id', noteIds);

    if (error) {
      console.error('Error fetching notes for context:', error);
      return '';
    }

    if (!notes || notes.length === 0) {
      return '';
    }

    // For the first message, include comprehensive note content
    if (isFirstMessage) {
      // Format notes for better context with full content
      let formattedNotes = '  IMPORTANT - USER HAS ATTACHED NOTES WITH THIS CONTENT:\n';
      formattedNotes += '  =========================================\n\n';

      notes.forEach((note, index) => {
        formattedNotes += `  NOTE ${index + 1} - ID: "${note.id}" - Title: "${note.title}"\n\n`;
        formattedNotes += `  Content:\n${note.summary || note.content || "No content"}\n\n`;
      });

      formattedNotes += '  =========================================\n';
      
      console.log(`FIRST MESSAGE: Full note context included for ${notes.length} notes`);
      return formattedNotes;
    } 
    // For subsequent messages, only include note IDs and titles for reference
    else {
      let formattedNotes = '  REFERENCE - User has these notes attached (IDs and titles only):\n';
      
      notes.forEach((note, index) => {
        formattedNotes += `  NOTE ${index + 1} - ID: "${note.id}" - Title: "${note.title}"\n`;
      });
      
      console.log(`SUBSEQUENT MESSAGE: Minimal note context included for ${notes.length} notes`);
      return formattedNotes;
    }
  } catch (error) {
    console.error('Error formatting notes context:', error);
    return '';
  }
};

// Function to safely get attached notes from either the new table or legacy field
const getAttachedNoteIds = async (chatId: string): Promise<string[]> => {
  try {
    // First try the chat_attached_notes table using the admin client to bypass RLS
    const { data: attachedNotes, error: attachedNotesError } = await adminClient
      .from('chat_attached_notes')
      .select('note_id')
      .eq('chat_id', chatId);
    
    if (!attachedNotesError && attachedNotes && attachedNotes.length > 0) {
      console.log(`Found ${attachedNotes.length} notes in chat_attached_notes table`);
      return attachedNotes.map(item => item.note_id);
    }
    
    // Fallback to legacy note_ids field
    console.log('Falling back to legacy note_ids field');
    const { data: chat, error: chatError } = await adminClient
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

// Function to summarize conversation history to reduce token count
const summarizeConversation = (messages: any[]): any[] => {
  // If we have fewer than 10 messages, no need to summarize
  if (messages.length < 10) {
    return messages;
  }
  
  // Keep all system messages
  const systemMessages = messages.filter(msg => msg.role === 'system');
  
  // For user and assistant messages:
  // - Keep the 4 most recent messages
  // - For the rest, summarize by keeping just the first 100 chars
  const nonSystemMessages = messages
    .filter(msg => msg.role !== 'system')
    .map((msg, index, array) => {
      const isRecentMessage = index >= array.length - 4;
      
      if (isRecentMessage) {
        return msg; // Keep recent messages intact
      } else {
        // For older messages, truncate content
        const truncatedContent = msg.content.length > 100 
          ? msg.content.substring(0, 100) + '...' 
          : msg.content;
        
        return {
          role: msg.role,
          content: truncatedContent
        };
      }
    });
  
  return [...systemMessages, ...nonSystemMessages];
};

serve(async (req) => {
  // Handle CORS pre-flight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const requestBody = await req.json()

    console.log('Request received:', {
      chatId: requestBody.chatId || 'none',
      isFirstMessage: requestBody.isFirstMessage || false,
      contextAlreadySent: requestBody.contextAlreadySent || false,
      messageCount: requestBody.messages?.length || 0,
      hasNoteIds: (requestBody.noteIds?.length > 0) || false,
    });

    // Extract data from the request body
    const { 
      messages, 
      isFirstMessage = false, 
      contextAlreadySent = false 
    } = requestBody;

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
      console.log(`Processing request for chat ${requestBody.chatId}`);
      
      // Get note IDs from either the new table or legacy field
      const attachedNoteIds = await getAttachedNoteIds(requestBody.chatId);
      
      // Add any new note IDs to our collection
      if (attachedNoteIds.length > 0) {
        uniqueNoteIds = [...new Set([...uniqueNoteIds, ...attachedNoteIds])];
      }
    }
    
    // Format and fetch notes content - use different formats based on whether this is the first message
    // and if context has already been sent
    let noteContext = '';
    if (uniqueNoteIds.length > 0) {
      // Only send full context if it's the first message AND context hasn't been sent yet
      const shouldSendFullContext = isFirstMessage && !contextAlreadySent;
      
      console.log(`Note context decision - uniqueNoteIds: ${uniqueNoteIds.length}, isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}, shouldSendFullContext: ${shouldSendFullContext}`);
      
      if (shouldSendFullContext) {
        console.log(`Fetching FULL notes context for ${uniqueNoteIds.length} notes`);
        noteContext = await formatNotesContext(uniqueNoteIds, true);
      } else if (uniqueNoteIds.length > 0) {
        console.log(`Fetching MINIMAL notes context for ${uniqueNoteIds.length} notes`);
        noteContext = await formatNotesContext(uniqueNoteIds, false);
      }
    } else {
      console.log('No notes attached to this chat, skipping context fetch');
    }

    // Include the system prompt
    const systemPrompt = {
      role: 'system',
      content: `You are an assistant helping brainstorm ideas. Focus on answering the user's questions and providing helpful and creative insights. Be concise and to the point.`,
    }

    // Add note context to the system prompt if available
    if (noteContext) {
      console.log(`Adding note context to system prompt (length: ${noteContext.length} chars)`);
      systemPrompt.content += `\n${noteContext}`;
    } else {
      console.log('No note context to add to system prompt');
    }

    // Apply conversation summarization to reduce token count
    let processedMessages = summarizeConversation([...messages]);
    
    // Add the system prompt to the beginning of the messages array
    processedMessages.unshift(systemPrompt);
    
    console.log(`Sending ${processedMessages.length} messages to OpenAI API`);

    // Call the OpenAI API with the environment variable API key
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAIKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: processedMessages,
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
    console.log('Successfully generated response');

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
