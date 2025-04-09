import { getChatCompletion } from '../services/openaiService.ts';
import { getNotesForChat } from '../services/noteService.ts';
import { getMetaSummariesForChat } from '../services/metaSummaryService.ts';
import { fetchBraveSearchResults, formatSearchResultsForPrompt } from '../services/braveSearchService.ts';
import { adminClient } from '../utils/supabaseClient.ts';

// Get the system prompt for brainstorming
async function getBrainstormingSystemPrompt(): Promise<string> {
  try {
    console.log('Fetching brainstorming system prompt');
    const { data, error } = await adminClient
      .from('system_prompts')
      .select('content')
      .eq('id', 'brainstorming')
      .single();

    if (error) {
      console.error('Error fetching system prompt:', error);
      return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
    }

    console.log('Successfully fetched brainstorming system prompt');
    return data.content;
  } catch (error) {
    console.error('Error in getBrainstormingSystemPrompt:', error);
    return 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
  }
}

// Detect if the message is likely requesting web search
function detectSearchIntent(message: string): boolean {
  const searchPhrases = [
    'search for', 'search the web', 'search the internet', 'look up', 'find information',
    'search online', 'google', 'search google', 'find on the web', 'look online',
    'web search', 'internet search', 'find out', 'research', 'check online',
    'what is the latest', 'recent news', 'current information', 'updated info',
    'tell me about', 'what happened', 'can you find'
  ];
  
  const messageLower = message.toLowerCase();
  
  return searchPhrases.some(phrase => messageLower.includes(phrase.toLowerCase()));
}

// Extract the search query from a message
function extractSearchQuery(message: string): string {
  // Remove common search prefixes to get the actual query
  const prefixes = [
    'search for', 'search the web for', 'search the internet for', 'look up', 
    'find information on', 'search online for', 'google', 'search google for', 
    'find on the web', 'look online for', 'web search', 'internet search for', 
    'find out about', 'research', 'check online for', 'what is the latest on',
    'recent news about', 'current information on', 'updated info on',
    'tell me about', 'what happened with', 'can you find information on'
  ];
  
  let query = message;
  
  // Try to extract the query by removing prefixes
  for (const prefix of prefixes) {
    if (message.toLowerCase().includes(prefix)) {
      const start = message.toLowerCase().indexOf(prefix) + prefix.length;
      query = message.substring(start).trim();
      break;
    }
  }
  
  // If the query still looks like the whole message, use sentence analysis
  // to try to extract just the core question
  if (query === message) {
    // Very simple extraction - get the first sentence if it contains a question word
    const questionWords = ['what', 'who', 'where', 'when', 'why', 'how'];
    const sentences = message.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      if (questionWords.some(word => lower.includes(word))) {
        query = sentence.trim();
        break;
      }
    }
  }
  
  // If still nothing useful extracted, just use the whole message
  return query;
}

// Handle chat completion requests
export async function handleChatCompletion({ 
  messages, 
  chatId, 
  noteIds = [],
  metaSummaryIds = [], 
  isFirstMessage = false,
  contextAlreadySent = false,
  enableWebSearch = false
}: {
  messages: any[],
  chatId?: string,
  noteIds?: string[],
  metaSummaryIds?: string[],
  isFirstMessage?: boolean,
  contextAlreadySent?: boolean,
  enableWebSearch?: boolean
}) {
  console.log(`Handling chat completion for chat ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);
  console.log(`Provided note IDs: ${noteIds.length}, meta-summary IDs: ${metaSummaryIds.length}`);
  console.log(`Web search initially enabled: ${enableWebSearch}`);

  try {
    // Process chat if chatId is provided
    let chatNotes = [];
    let chatMetaSummaries = [];
    
    // Check the latest user message for search intent if not explicitly enabled
    let searchQuery = null;
    if (!enableWebSearch && messages.length > 0) {
      const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
      if (lastUserMessage && detectSearchIntent(lastUserMessage.content)) {
        console.log('Search intent detected in the message');
        enableWebSearch = true;
        searchQuery = extractSearchQuery(lastUserMessage.content);
        console.log(`Extracted search query: "${searchQuery}"`);
      }
    } else if (enableWebSearch && messages.length > 0) {
      // If web search is already enabled, still extract the query
      const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
      if (lastUserMessage) {
        searchQuery = extractSearchQuery(lastUserMessage.content);
        console.log(`Extracted search query from enabled search: "${searchQuery}"`);
      }
    }
    
    // Initialize the search results variable
    let searchResults = null;
    
    // If web search is enabled and we have a query, fetch search results
    if (enableWebSearch && searchQuery) {
      try {
        console.log(`Performing web search for query: "${searchQuery}"`);
        searchResults = await fetchBraveSearchResults(searchQuery);
        console.log(`Search completed with ${searchResults?.web?.results?.length || 0} results`);
        
        // Additional detailed logging to debug search results
        if (searchResults?.web?.results?.length > 0) {
          console.log('Search results summary:');
          searchResults.web.results.forEach((result: any, index: number) => {
            console.log(`- Result ${index + 1}: ${result.title} (${result.url})`);
          });
        } else {
          console.log('No search results returned from Brave Search API');
        }
      } catch (searchError) {
        console.error("Error performing web search:", searchError);
        console.error("Error details:", searchError.stack || "No stack trace available");
        // Continue without search results if there's an error
      }
    }
    
    if (chatId) {
      // Only attempt to fetch additional context for the first message or if context hasn't been sent
      if (!contextAlreadySent) {
        console.log("Adding context to this message");
        
        try {
          // Get notes attached to the chat
          chatNotes = await getNotesForChat(chatId);
          console.log(`Found ${chatNotes.length} notes attached to chat ${chatId}`);
          
          // Get meta-summaries attached to the chat
          chatMetaSummaries = await getMetaSummariesForChat(chatId);
          console.log(`Found ${chatMetaSummaries.length} meta-summaries attached to chat ${chatId}`);
          
          if (chatMetaSummaries.length > 0) {
            console.log("Meta summaries content preview:");
            chatMetaSummaries.forEach(ms => {
              console.log(`- ${ms.title}: ${ms.content.substring(0, 100)}...`);
            });
          }
        } catch (contextError) {
          console.error("Error retrieving context for chat:", contextError);
          // Continue without context if there's an error
        }
      }
      
      // Get the system prompt
      let systemPrompt = 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.';
      try {
        systemPrompt = await getBrainstormingSystemPrompt();
      } catch (promptError) {
        console.error("Error retrieving system prompt:", promptError);
        // Continue with default prompt if there's an error
      }
      
      // If web search is enabled, add to the system prompt
      if (enableWebSearch) {
        systemPrompt += '\n\nYou have access to web search results that will be provided as context when needed. When using information from search results, cite your sources using the format [1], [2], etc.';
      }
      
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
        
        // Add instructions on how to utilize meta-summaries
        const metaInstructions = `
You have been provided with meta-summaries that contain synthesized information from multiple notes. 
When the user asks about this content or when it's relevant to the conversation:
1. Refer to the specific meta-summary by title when appropriate
2. Suggest possible actions the user might take based on this information, such as:
   - Creating quiz questions to test knowledge
   - Outlining study plans
   - Identifying key concepts for further exploration
   - Developing projects based on the material
3. Offer to elaborate on any specific part of the meta-summary content
        `;
        
        messages = [
          ...messages,
          {
            role: "system",
            content: `${metaInstructions}\n\nThe following meta-summaries are relevant to this conversation:\n\n${metaSummariesContext}`
          }
        ];
        
        console.log("Added meta-summaries context to messages");
      }
    } else {
      // Basic system prompt for chats without a chatId
      let systemPrompt = "You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.";
      
      // If web search is enabled, add to the system prompt
      if (enableWebSearch) {
        systemPrompt += '\n\nYou have access to web search results that will be provided as context when needed. When using information from search results, cite your sources using the format [1], [2], etc.';
      }
      
      messages = [
        { role: "system", content: systemPrompt },
        ...messages
      ];
    }
    
    // Add search results to the messages if available
    if (searchResults && searchResults.web && searchResults.web.results && searchResults.web.results.length > 0) {
      const formattedSearchResults = formatSearchResultsForPrompt(searchResults);
      console.log("Adding formatted search results to messages");
      console.log("Search results length:", formattedSearchResults.length);
      console.log("Search results preview:", formattedSearchResults.substring(0, 200) + "...");
      
      messages = [
        ...messages,
        {
          role: "system",
          content: formattedSearchResults
        }
      ];
    } else if (enableWebSearch) {
      console.log("Web search was requested but no results were found or an error occurred");
      messages = [
        ...messages,
        {
          role: "system",
          content: "Web search was requested, but no relevant results were found. Please answer based on your existing knowledge."
        }
      ];
    }

    // Get the chat completion from OpenAI without using their built-in web search tool
    // Instead, we've already added the search results to the context
    console.log(`Sending ${messages.length} messages to OpenAI for completion`);
    const response = await getChatCompletion(messages, false);

    // Return the response
    return {
      response,
      messages: messages.filter(msg => msg.role !== 'system'), // Remove system messages from response
      webSearchUsed: enableWebSearch && searchResults && searchResults.web && searchResults.web.results && searchResults.web.results.length > 0
    };
  } catch (error) {
    console.error("Error in handleChatCompletion:", error);
    console.error("Error details:", error.stack);
    throw error; // Rethrow to be handled at the edge function level
  }
}

// This is the function expected by index.ts
export async function handleChatRequest(req: Request): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
  
  // Parse the request body
  try {
    const { messages, chatId, noteIds, metaSummaryIds, isFirstMessage, contextAlreadySent, enableWebSearch } = await req.json();
    
    console.log("Chat request received with params:", {
      messageCount: messages.length,
      chatId: chatId || 'not provided',
      noteIdsCount: noteIds?.length || 0,
      metaSummaryIdsCount: metaSummaryIds?.length || 0,
      isFirstMessage: isFirstMessage || false,
      contextAlreadySent: contextAlreadySent || false,
      enableWebSearch: enableWebSearch || false
    });
    
    // Process the chat completion
    const result = await handleChatCompletion({
      messages,
      chatId,
      noteIds,
      metaSummaryIds,
      isFirstMessage,
      contextAlreadySent,
      enableWebSearch
    });
    
    // Return the chat completion result
    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );
  } catch (error) {
    console.error("Error handling chat request:", error);
    
    return new Response(
      JSON.stringify({
        error: "Failed to process chat request",
        details: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
}
