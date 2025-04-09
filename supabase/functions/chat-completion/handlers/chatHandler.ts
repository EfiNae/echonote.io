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

// Enhanced search intent detection with more patterns
function detectSearchIntent(message: string): boolean {
  // Check if the message is in Hebrew first
  const hebrewDetector = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
  const isHebrewMessage = hebrewDetector.test(message);
  
  // Log detection attempt
  console.log(`Checking search intent in message: "${message.substring(0, 100)}${message.length > 100 ? '...' : ''}"`);
  console.log(`Is Hebrew detected: ${isHebrewMessage}`);
  
  if (isHebrewMessage) {
    // Hebrew search phrases
    const hebrewSearchPhrases = [
      'חפש', 'תחפש', 'חיפוש', 'תמצא', 'למצוא', 'לחפש',
      'חפש באינטרנט', 'חפש ברשת', 'מצא מידע', 'מצא לי',
      'חפש לי', 'תבדוק', 'בדוק', 'מידע על', 'מה זה',
      'תמצא לי', 'אני רוצה לדעת על', 'אני מחפש', 'חפשי',
      'תמצאי', 'ספר לי על', 'מה ידוע על'
    ];
    
    // Hebrew question patterns as strings (since regex is complex for Hebrew)
    const hebrewQuestionPhrases = [
      'מה', 'איך', 'למה', 'מדוע', 'מתי', 'איפה', 'היכן',
      'האם', 'כמה', 'איזה', 'מי', 'איזו', 'באיזה'
    ];
    
    // Check for Hebrew search phrases
    for (const phrase of hebrewSearchPhrases) {
      if (message.includes(phrase)) {
        console.log(`Hebrew search intent detected with phrase: "${phrase}"`);
        return true;
      }
    }
    
    // Check for Hebrew question phrases
    for (const phrase of hebrewQuestionPhrases) {
      // Add word boundary check by ensuring the phrase is followed by a space or punctuation
      const wordBoundaryPattern = new RegExp(`\\b${phrase}\\b`);
      if (wordBoundaryPattern.test(message)) {
        console.log(`Hebrew search intent detected with question phrase: "${phrase}"`);
        return true;
      }
    }
    
    // If Hebrew text contains a question mark, it's likely a search
    if (message.includes('?')) {
      console.log(`Hebrew search intent detected with question mark`);
      return true;
    }
    
    // For short Hebrew messages (likely direct questions)
    if (message.length < 50 && hebrewQuestionPhrases.some(phrase => message.startsWith(phrase))) {
      console.log(`Hebrew search intent detected in short question`);
      return true;
    }
  }
  
  // English search phrases
  const searchPhrases = [
    'search for', 'search the web', 'search the internet', 'look up', 'find information',
    'search online', 'google', 'search google', 'find on the web', 'look online',
    'web search', 'internet search', 'find out', 'research', 'check online',
    'what is the latest', 'recent news', 'current information', 'updated info',
    'tell me about', 'what happened', 'can you find', 'search about', 'look for',
    'find me', 'get me information', 'search more about', 'find articles about',
    'find research on', 'get data on', 'retrieve information about', 'browse for',
    'can you search', 'please search', 'find news about', 'find resources about',
    'find studies on', 'find papers on', 'search the latest about'
  ];
  
  const messageLower = message.toLowerCase();
  
  // First check for direct search requests
  for (const phrase of searchPhrases) {
    if (messageLower.includes(phrase.toLowerCase())) {
      console.log(`Search intent detected with phrase: "${phrase}"`);
      return true;
    }
  }
  
  // Check for question patterns that likely need web search
  const questionPatterns = [
    /what (is|are|was|were) the latest/i,
    /when (did|was|will)/i,
    /where (is|are|can i)/i,
    /who (is|are|was|were)/i,
    /how (to|can|do|does)/i,
    /can you (tell|find) (me|out) (about|what|when|where|why|how)/i
  ];
  
  for (const pattern of questionPatterns) {
    if (pattern.test(messageLower)) {
      console.log(`Search intent detected with question pattern: ${pattern}`);
      return true;
    }
  }
  
  console.log('No search intent detected');
  return false;
}

// Improved extraction of search query from user message
function extractSearchQuery(message: string): string {
  // Check if the message is in Hebrew first
  const hebrewDetector = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
  const isHebrewMessage = hebrewDetector.test(message);
  
  // Log the incoming message for extraction
  console.log(`Extracting search query from: "${message.substring(0, 100)}${message.length > 100 ? '...' : ''}"`);
  console.log(`Is Hebrew detected for query extraction: ${isHebrewMessage}`);
  
  if (isHebrewMessage) {
    // Hebrew search prefixes to potentially remove
    const hebrewPrefixes = [
      'חפש', 'תחפש', 'חיפוש', 'תמצא', 'למצוא', 'לחפש',
      'חפש באינטרנט', 'חפש ברשת', 'מצא מידע', 'מצא לי',
      'חפש לי', 'תבדוק', 'בדוק', 'מידע על', 'מה זה',
      'ספר לי על', 'מה ידוע על'
    ];
    
    let query = message;
    
    // Try to extract the query by removing Hebrew prefixes
    for (const prefix of hebrewPrefixes) {
      if (message.includes(prefix)) {
        const start = message.indexOf(prefix) + prefix.length;
        query = message.substring(start).trim();
        console.log(`Extracted Hebrew query after removing prefix "${prefix}": "${query}"`);
        break;
      }
    }
    
    // For Hebrew question phrases, keep the whole message as the query
    // This works better for Hebrew where the structure is different
    if (query === message) {
      console.log(`Using the entire Hebrew message as query: "${query}"`);
    }
    
    // If query is too long, trim it to a reasonable length
    if (query.length > 150) {
      console.log(`Hebrew query too long (${query.length} chars), trimming to 150 chars`);
      query = query.substring(0, 150);
    }
    
    console.log(`Final Hebrew search query: "${query}"`);
    return query;
  }
  
  // English search prefixes
  const prefixes = [
    'search for', 'search the web for', 'search the internet for', 'look up', 
    'find information on', 'search online for', 'google', 'search google for', 
    'find on the web', 'look online for', 'web search', 'internet search for', 
    'find out about', 'research', 'check online for', 'what is the latest on',
    'recent news about', 'current information on', 'updated info on',
    'tell me about', 'what happened with', 'can you find information on',
    'search more about', 'search about', 'please search for', 'please search',
    'find me information about', 'get me information on', 'can you search for'
  ];
  
  let query = message;
  
  // Try to extract the query by removing prefixes
  for (const prefix of prefixes) {
    if (message.toLowerCase().includes(prefix.toLowerCase())) {
      const start = message.toLowerCase().indexOf(prefix.toLowerCase()) + prefix.length;
      query = message.substring(start).trim();
      console.log(`Extracted query after removing prefix "${prefix}": "${query}"`);
      break;
    }
  }
  
  // If the query still looks like the whole message, use more advanced extraction
  if (query === message) {
    // Extract key question patterns
    const questionPatterns = [
      /what (is|are|was|were) (.*?)\??$/i,  // "What is visceral fat?"
      /when (did|was|will) (.*?)\??$/i,     // "When was the first computer invented?"
      /where (is|are|can i) (.*?)\??$/i,    // "Where is the Great Barrier Reef?"
      /who (is|are|was|were) (.*?)\??$/i,   // "Who is Marie Curie?"
      /how (to|can|do|does) (.*?)\??$/i,    // "How to reduce stress?"
      /why (is|are|do|does) (.*?)\??$/i     // "Why is the sky blue?"
    ];
    
    for (const pattern of questionPatterns) {
      const match = message.match(pattern);
      if (match && match[2]) {
        query = match[0].trim();
        console.log(`Extracted query using question pattern: "${query}"`);
        break;
      }
    }
    
    // If still no match, try to extract from sentences with question words
    if (query === message) {
      const questionWords = ['what', 'who', 'where', 'when', 'why', 'how'];
      const sentences = message.split(/[.!?]+/).filter(s => s.trim().length > 0);
      
      for (const sentence of sentences) {
        const lower = sentence.toLowerCase();
        if (questionWords.some(word => lower.includes(word))) {
          query = sentence.trim();
          console.log(`Extracted query from sentence with question word: "${query}"`);
          break;
        }
      }
    }
  }
  
  // If query is too long, trim it to a reasonable length
  if (query.length > 150) {
    console.log(`Query too long (${query.length} chars), trimming to 150 chars`);
    query = query.substring(0, 150);
  }
  
  // If still nothing useful extracted, just use the whole message (up to 150 chars)
  if (query === message && query.length > 150) {
    query = message.substring(0, 150);
    console.log(`Using trimmed message as query: "${query}"`);
  }
  
  console.log(`Final search query: "${query}"`);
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
  console.log(`=== STARTING CHAT COMPLETION ===`);
  console.log(`Chat ID: ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);
  console.log(`Provided note IDs: ${noteIds.length}, meta-summary IDs: ${metaSummaryIds.length}`);
  console.log(`Web search initially enabled: ${enableWebSearch}`);

  try {
    // Process chat if chatId is provided
    let chatNotes = [];
    let chatMetaSummaries = [];
    
    // Check the latest user message for search intent if not explicitly enabled
    let searchQuery = null;
    let webSearchUsed = false;
    
    if (!enableWebSearch && messages.length > 0) {
      const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
      if (lastUserMessage) {
        console.log(`Checking search intent in last user message: "${lastUserMessage.content.substring(0, 100)}${lastUserMessage.content.length > 100 ? '...' : ''}"`);
        if (detectSearchIntent(lastUserMessage.content)) {
          console.log('Search intent detected in the message');
          enableWebSearch = true;
          searchQuery = extractSearchQuery(lastUserMessage.content);
          console.log(`Extracted search query: "${searchQuery}"`);
        }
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
        
        if (searchResults?.web?.results?.length > 0) {
          console.log('Search results successfully retrieved');
          webSearchUsed = true;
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
      
      // Enhance system prompt with web search capabilities
      if (enableWebSearch) {
        systemPrompt += '\n\nYou have access to web search results that will be provided when needed. ' +
          'IMPORTANT: When using information from search results, ALWAYS cite your sources using the format [1], [2], etc. ' +
          'Include URLs when appropriate so the user can visit the sources directly. ' +
          'If no search results are available for a query, inform the user clearly.';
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
      
      // Enhance system prompt with web search capabilities
      if (enableWebSearch) {
        systemPrompt += '\n\nYou have access to web search results that will be provided when needed. ' +
          'IMPORTANT: When using information from search results, ALWAYS cite your sources using the format [1], [2], etc. ' +
          'Include URLs when appropriate so the user can visit the sources directly. ' +
          'If no search results are available for a query, inform the user clearly.';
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
      
      // Add a specific instruction to ensure the model uses the search results
      messages = [
        ...messages,
        {
          role: "system",
          content: "IMPORTANT: You now have access to web search results. Please use this information to provide an informed response to the user's query. ALWAYS cite your sources using the format [1], [2], etc."
        }
      ];
      
      webSearchUsed = true;
    } else if (enableWebSearch) {
      console.log("Web search was requested but no results were found or an error occurred");
      messages = [
        ...messages,
        {
          role: "system",
          content: "Web search was requested, but no relevant results were found. Please inform the user that you attempted to search but couldn't find specific information, and answer based on your existing knowledge."
        }
      ];
    }

    // Get the chat completion from OpenAI
    console.log(`Sending ${messages.length} messages to OpenAI for completion`);
    console.log("System messages content preview:");
    messages.filter(msg => msg.role === 'system').forEach((msg, i) => {
      console.log(`- System message ${i + 1}: ${msg.content.substring(0, 100)}...`);
    });
    
    const response = await getChatCompletion(messages, false);
    console.log("Received response from OpenAI");
    console.log(`Response length: ${response.length}`);
    console.log(`Response preview: ${response.substring(0, 100)}...`);
    
    // Check if the response contains citations [1], [2], etc. as an indicator that search results were used
    const citationPattern = /\[\d+\]/;
    const containsCitations = citationPattern.test(response);
    
    if (webSearchUsed) {
      console.log(`Response contains citations: ${containsCitations}`);
      if (!containsCitations) {
        console.log("WARNING: Web search was used but no citations were found in the response");
      }
    }
    
    console.log(`=== COMPLETED CHAT COMPLETION ===`);

    // Return the response
    return {
      response,
      messages: messages.filter(msg => msg.role !== 'system'), // Remove system messages from response
      webSearchUsed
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
  
  console.log("=== HANDLING CHAT REQUEST ===");
  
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
    console.error("Error stack trace:", error.stack);
    
    return new Response(
      JSON.stringify({
        error: "Failed to process chat request",
        details: error.message,
        stack: error.stack
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
}
