
import { getChatCompletion } from '../services/openaiService.ts';
import { getNotesForChat } from '../services/noteService.ts';
import { getMetaSummariesForChat } from '../services/metaSummaryService.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.31.0';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const supabaseClient = createClient(supabaseUrl, supabaseKey);

// Get the system prompt for brainstorming
async function getBrainstormingSystemPrompt(): Promise<string> {
  try {
    const { data, error } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'brainstorming')
      .single();

    if (error) {
      console.error('Error fetching system prompt:', error);
      return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
    }

    return data.content;
  } catch (error) {
    console.error('Error in getBrainstormingSystemPrompt:', error);
    return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
  }
}

// Get the system prompt for meta-summary discussion
async function getMetaSummaryDiscussionPrompt(): Promise<string> {
  try {
    const { data, error } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'metaSummaryDiscussion')
      .single();

    if (error) {
      console.error('Error fetching meta-summary discussion prompt:', error);
      return `
You are an AI Brainstorming Assistant.
The user just attached a meta-summary. Immediately:
1. Briefly restate key points of the meta-summary in your own words (1-2 sentences).
2. Provide at least three creative directions or action steps for deeper brainstorming based on the meta-summary content.
3. Ask a thought-provoking question that encourages the user to explore one of these directions further.

Be specific, actionable, and creative. The user is counting on your guidance to make the most of this meta-summary.
      `;
    }

    return data.content;
  } catch (error) {
    console.error('Error in getMetaSummaryDiscussionPrompt:', error);
    return `
You are an AI Brainstorming Assistant.
The user just attached a meta-summary. Immediately:
1. Briefly restate key points of the meta-summary in your own words (1-2 sentences).
2. Provide at least three creative directions or action steps for deeper brainstorming based on the meta-summary content.
3. Ask a thought-provoking question that encourages the user to explore one of these directions further.

Be specific, actionable, and creative. The user is counting on your guidance to make the most of this meta-summary.
    `;
  }
}

// Handle chat completion requests
export async function handleChatCompletion({ 
  messages, 
  chatId, 
  noteIds = [],
  metaSummaryIds = [], 
  isFirstMessage = false,
  contextAlreadySent = false,
  metaSummaryDiscussion = false,
  systemPrompt = ''
}: {
  messages: any[],
  chatId?: string,
  noteIds?: string[],
  metaSummaryIds?: string[],
  isFirstMessage?: boolean,
  contextAlreadySent?: boolean,
  metaSummaryDiscussion?: boolean,
  systemPrompt?: string
}) {
  console.log(`Handling chat completion for chat ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}, metaSummaryDiscussion: ${metaSummaryDiscussion}`);
  console.log(`Provided note IDs: ${noteIds.length}, meta-summary IDs: ${metaSummaryIds.length}`);
  
  // Handle meta-summary discussion requests (specifically triggered when a meta-summary is attached)
  if (metaSummaryDiscussion) {
    console.log("Processing a meta-summary discussion request with custom system prompt");
    
    try {
      // If no custom system prompt is provided, get the default one
      if (!systemPrompt) {
        systemPrompt = await getMetaSummaryDiscussionPrompt();
      }
      
      // Temperature set to 0.7 for more creative responses
      console.log(`Using system prompt for meta-summary discussion: ${systemPrompt.substring(0, 100)}...`);
      
      const customMessages = [
        { role: "system", content: systemPrompt },
        ...messages
      ];
      
      console.log(`Sending ${customMessages.length} messages to GPT-4o for meta-summary discussion (temperature 0.7)`);
      const response = await getChatCompletion(customMessages, 0.7);
      
      return {
        response,
        messages: messages
      };
    } catch (error) {
      console.error("Error in meta-summary discussion:", error);
      throw error; // Propagate the error to be handled by the caller
    }
  }

  try {
    // Process chat if chatId is provided
    if (chatId) {
      // Only attempt to fetch additional context for the first message or if context hasn't been sent
      if (isFirstMessage && !contextAlreadySent) {
        console.log("First message detected, adding context");
        
        try {
          // Get notes attached to the chat
          const chatNotes = await getNotesForChat(chatId);
          console.log(`Found ${chatNotes.length} notes attached to chat ${chatId}`);
          
          // Get meta-summaries attached to the chat
          const chatMetaSummaries = await getMetaSummariesForChat(chatId);
          console.log(`Found ${chatMetaSummaries.length} meta-summaries attached to chat ${chatId}`);
          
          if (chatNotes.length > 0 || chatMetaSummaries.length > 0) {
            // Get the system prompt
            const systemPrompt = await getBrainstormingSystemPrompt();
            
            // Add the system prompt message
            messages = [
              { role: "system", content: systemPrompt },
              ...messages
            ];
            
            // Add contextual information from notes if available
            if (chatNotes.length > 0) {
              const notesContext = chatNotes.map(note => 
                `Note: "${note.title}"\n${note.summary || note.content || 'No content available'}`
              ).join('\n\n---\n\n');
              
              messages = [
                ...messages,
                {
                  role: "system",
                  content: `The following notes are relevant to this conversation:\n\n${notesContext}`
                }
              ];
            }
            
            // Add contextual information from meta-summaries if available
            if (chatMetaSummaries.length > 0) {
              const metaSummariesContext = chatMetaSummaries.map(ms => 
                `Meta-Summary: "${ms.title}"\n${ms.content}`
              ).join('\n\n---\n\n');
              
              messages = [
                ...messages,
                {
                  role: "system",
                  content: `The following meta-summaries are relevant to this conversation:\n\n${metaSummariesContext}`
                }
              ];
            }
          }
        } catch (error) {
          console.error("Error adding context to first message:", error);
          // Continue without context if there's an error
        }
      } else {
        // Basic system prompt for non-first messages
        messages = [
          { role: "system", content: "You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas." },
          ...messages
        ];
      }
    }

    // Get the chat completion from OpenAI
    console.log(`Sending ${messages.length} messages to GPT-4o for completion`);
    const response = await getChatCompletion(messages);

    // Return the response
    return {
      response,
      messages: messages.filter(msg => msg.role !== 'system') // Remove system messages from response
    };
  } catch (error) {
    console.error("Error in handleChatCompletion:", error);
    throw error; // Propagate the error to be handled by the caller
  }
}
