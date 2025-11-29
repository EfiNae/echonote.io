import { getChatCompletion } from '../services/openaiService.ts';
import { getClaudeChatCompletion } from '../services/claudeService.ts';
import { getNotesForChat } from '../services/noteService.ts';
import { getMetaSummariesForChat } from '../services/metaSummaryService.ts';
import { fetchBraveSearchResults, formatSearchResultsForPrompt } from '../services/braveSearchService.ts';
import { adminClient } from '../utils/supabaseClient.ts';
import { PersonaType, getPersonaSystemPrompt, DEFAULT_PERSONA } from '../services/personaService.ts';
import { getUserContextPrompt, extractUserIdFromRequest } from '../prompts/userContext.ts';
import { refineUserPrompt, isRefinementEnabled } from '../prompts/promptRefiner.ts';
import { enforceTokenBudget, getTokenBreakdown } from '../services/tokenBudgetService.ts';
import { shouldGenerateSummary, generateConversationSummary, getActiveSummary } from '../services/summarizationService.ts';
import { createStreamingResponse, getReasoningCompletion, type ReasoningStep } from '../services/gpt5StreamingService.ts';

// Get user's AI model preference from profile
async function getUserAIModelPreference(userId: string | null): Promise<'gpt' | 'claude'> {
  if (!userId) {
    console.log('No userId provided, defaulting to Claude');
    return 'claude'; // Default to Claude (recommended)
  }

  try {
    const { data: profile, error } = await adminClient
      .from('profiles')
      .select('ai_model_preference')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching user AI model preference:', error);
      return 'claude'; // Default to Claude on error
    }

    const preference = profile?.ai_model_preference || 'claude';
    console.log(`User AI model preference: ${preference}`);
    return preference as 'gpt' | 'claude';
  } catch (error) {
    console.error('Exception fetching user AI model preference:', error);
    return 'claude'; // Default to Claude on exception
  }
}

// Get user's web search auto-detect preference from profile
async function getWebSearchAutoDetectPreference(userId: string | null): Promise<boolean> {
  if (!userId) {
    console.log('No userId provided for web search auto-detect, defaulting to true');
    return true; // Default to auto-detect enabled
  }

  try {
    const { data: profile, error } = await adminClient
      .from('profiles')
      .select('web_search_auto_detect')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching web search auto-detect preference:', error);
      return true; // Default to enabled on error
    }

    const autoDetect = profile?.web_search_auto_detect ?? true;
    console.log(`User web search auto-detect preference: ${autoDetect}`);
    return autoDetect;
  } catch (error) {
    console.error('Exception fetching web search auto-detect preference:', error);
    return true; // Default to enabled on exception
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
  enableWebSearch = false,
  persona = DEFAULT_PERSONA,
  userId = null,
  reasoningEffort = 'medium'
}: {
  messages: any[],
  chatId?: string,
  noteIds?: string[],
  metaSummaryIds?: string[],
  isFirstMessage?: boolean,
  contextAlreadySent?: boolean,
  enableWebSearch?: boolean,
  persona?: PersonaType,
  userId?: string | null,
  reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high'
}) {
  console.log(`=== STARTING CHAT COMPLETION ===`);
  console.log(`Chat ID: ${chatId || 'unknown'}`);
  console.log(`isFirstMessage: ${isFirstMessage}, contextAlreadySent: ${contextAlreadySent}`);
  console.log(`Provided note IDs: ${noteIds.length}, meta-summary IDs: ${metaSummaryIds.length}`);
  console.log(`Web search initially enabled: ${enableWebSearch}`);
  console.log(`Persona: ${persona}`);
  console.log(`User ID: ${userId || 'not provided'}`);

  // Performance monitoring
  const perfStart = performance.now();
  const perfTimings: { [key: string]: number } = {};

  // Get user's web search auto-detect preference
  const autoDetectSearchIntent = await getWebSearchAutoDetectPreference(userId);
  console.log(`Web search auto-detect preference: ${autoDetectSearchIntent}`);

  // === LAYER 1: PROMPT REFINEMENT ===
  // For specialized personas, refine the user's last message using web search for best practices
  let promptWasRefined = false;
  if (isRefinementEnabled(persona) && messages.length > 0) {
    const lastUserMessageIndex = messages.map((m, i) => ({ ...m, index: i }))
      .filter(m => m.role === 'user')
      .pop()?.index;

    if (lastUserMessageIndex !== undefined && lastUserMessageIndex >= 0) {
      console.log('=== LAYER 1: PROMPT REFINEMENT ===');
      const refinementStart = performance.now();
      const originalMessage = messages[lastUserMessageIndex].content;

      const { refined, wasRefined, searchContext } = await refineUserPrompt(originalMessage, persona);

      perfTimings.promptRefinement = performance.now() - refinementStart;
      console.log(`⏱️ Prompt refinement took ${perfTimings.promptRefinement.toFixed(0)}ms`);

      if (wasRefined) {
        console.log('Prompt was refined by Layer 1');
        messages[lastUserMessageIndex].content = refined;
        promptWasRefined = true;

        // If refinement used web search, we may want to avoid duplicate search later
        if (searchContext) {
          console.log('Refinement included web search context');
        }
      } else {
        console.log('Prompt was not refined (skipped or failed)');
      }
    }
  }

  try {
    // Process chat if chatId is provided
    let chatNotes = [];
    let chatMetaSummaries = [];
    
    // Check the latest user message for search intent if not explicitly enabled
    // Only auto-detect if user has enabled auto-detection preference
    let searchQuery = null;
    let webSearchUsed = false;

    // Only run auto-detect if enableWebSearch is undefined (not explicitly set by toggle)
    if (enableWebSearch === undefined && autoDetectSearchIntent && messages.length > 0) {
      const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
      if (lastUserMessage) {
        console.log(`Auto-detect enabled. Checking search intent in last user message: "${lastUserMessage.content.substring(0, 100)}${lastUserMessage.content.length > 100 ? '...' : ''}"`);
        if (detectSearchIntent(lastUserMessage.content)) {
          console.log('Search intent detected in the message');
          enableWebSearch = true;
          searchQuery = extractSearchQuery(lastUserMessage.content);
          console.log(`Extracted search query: "${searchQuery}"`);
        } else {
          console.log('No search intent detected');
        }
      }
    } else if (enableWebSearch === false) {
      console.log('Toggle is explicitly OFF - web search disabled');
    } else if (enableWebSearch === true && messages.length > 0) {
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
    // Default to false if undefined (defensive fallback)
    if ((enableWebSearch ?? false) && searchQuery) {
      try {
        console.log(`Performing web search for query: "${searchQuery}"`);
        const searchStart = performance.now();
        searchResults = await fetchBraveSearchResults(searchQuery);
        perfTimings.webSearch = performance.now() - searchStart;
        console.log(`⏱️ Web search took ${perfTimings.webSearch.toFixed(0)}ms`);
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
        const contextStart = performance.now();

        try {
          // Get notes attached to the chat
          chatNotes = await getNotesForChat(chatId);
          console.log(`Found ${chatNotes.length} notes attached to chat ${chatId}`);

          // Get meta-summaries attached to the chat
          chatMetaSummaries = await getMetaSummariesForChat(chatId);
          console.log(`Found ${chatMetaSummaries.length} meta-summaries attached to chat ${chatId}`);

          perfTimings.contextFetch = performance.now() - contextStart;
          console.log(`⏱️ Context fetch took ${perfTimings.contextFetch.toFixed(0)}ms`);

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
      
      // === SYSTEM PROMPT FROM PERSONA ===
      console.log('=== BUILDING SYSTEM PROMPT FROM PERSONA ===');

      // Use persona prompt directly - no base layer
      const personaPrompt = await getPersonaSystemPrompt(persona);
      let systemPrompt = personaPrompt || 'You are a helpful assistant.';
      console.log(`Using ${persona} persona prompt directly`);

      // Add user context from profile
      console.log(`[ChatHandler] Attempting to add user context for userId: ${userId || 'null'}`);
      if (userId) {
        try {
          const userContext = await getUserContextPrompt(userId);
          if (userContext) {
            systemPrompt += `\n${userContext}`;
            console.log('[ChatHandler] ✓ User context added to system prompt');
            console.log('[ChatHandler] User context length:', userContext.length, 'characters');
          } else {
            console.log('[ChatHandler] ⚠️ getUserContextPrompt returned empty string');
          }
        } catch (contextError) {
          console.error('[ChatHandler] ⚠️ Error getting user context:', contextError);
          // Continue without user context
        }
      } else {
        console.log('[ChatHandler] ⚠️ No userId available, skipping user context');
      }

      // Enhance system prompt with web search capabilities
      if (enableWebSearch) {
        systemPrompt += '\n\nYou have access to web search results that will be provided when needed. ' +
          'When using information from search results, cite sources using inline markdown links like [descriptive text](url). ' +
          'Embed links naturally in your response text. ' +
          'If no search results are available for a query, inform the user clearly.';
      }
      
      // Build initial message array with persona system prompt
      messages = [
        { role: "system", content: systemPrompt },
        ...messages
      ];

      // LAYER 1: Add note context IMMEDIATELY after persona prompt (only when notes are attached)
      if (chatNotes.length > 0) {
        console.log(`Adding ${chatNotes.length} note(s) to context with enhanced visibility`);

        // Build note index for multi-note scenarios
        const noteIndex = chatNotes.map((note, idx) =>
          `${idx + 1}. "${note.title}" - ${(note.content || note.summary || '').substring(0, 50)}...`
        ).join('\n');

        // Format each note with clear structure and numbering
        const notesContext = chatNotes.map((note, idx) => {
          const fullContent = note.content || note.summary || 'No content available';

          // Always send full content (contextAlreadySent is always false per frontend)
          return `📄 Note #${idx + 1}: "${note.title}"\n\n${fullContent}`;
        }).join('\n\n' + '─'.repeat(50) + '\n\n');

        // Create strong, explicit note context message with CONDITIONAL MANDATORY constraint
        const noteContextMessage = {
          role: "system",
          content: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔔 CRITICAL: ATTACHED NOTES AVAILABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The user has attached ${chatNotes.length} note(s) to this conversation.
YOU HAVE COMPLETE ACCESS to the full content of these notes.

${notesContext}

${'─'.repeat(50)}

📋 INSTRUCTIONS FOR USING THESE NOTES:

${chatNotes.length > 1 ? `When the user refers to "the note" without specifying which one, ask them to clarify by showing this list:
${noteIndex}

` : ''}✅ CRITICAL REQUIREMENTS:
- If the user's query relates to the attached notes, you MUST quote or reference them in your response
- If the query is NOT related to the notes, briefly acknowledge they're available but explain they're not relevant to this specific query
- When using notes, start with: "Based on Note #X..." or quote directly
- When not using notes, respond with: "While your notes cover [topic], this query is about [different topic]..."

❌ DO NOT:
- Say you cannot access attachments or files
- Claim you need the content to be pasted
- Ignore relevant note information when answering related questions
- Force note references when the query is unrelated

The notes are provided in FULL above. Use them naturally when relevant.`
        };

        // Insert note context right after persona prompt (position 1)
        messages.splice(1, 0, noteContextMessage);

        console.log(`Note context inserted at position 1 (immediately after persona prompt)`);

        // DUAL-POSITION INJECTION: Add reminder before user's latest message (combat "Lost in the Middle")
        // Find the last user message index
        const userMessageIndices = messages
          .map((msg, idx) => msg.role === 'user' ? idx : -1)
          .filter(idx => idx !== -1);

        if (userMessageIndices.length > 0) {
          const lastUserIndex = userMessageIndices[userMessageIndices.length - 1];

          // Insert reminder just before the last user message
          const reminderMessage = {
            role: "system",
            content: `📌 REMINDER: ${chatNotes.length} note(s) are attached to this conversation (see above for full content). Use them if relevant to the user's query.`
          };

          messages.splice(lastUserIndex, 0, reminderMessage);
          console.log(`Note reminder inserted at position ${lastUserIndex} (before user's latest message) for attention boost`);
        }
      }
      
      // LAYER 2: Add meta-summary context (only when meta-summaries are attached)
      if (chatMetaSummaries.length > 0) {
        console.log(`Adding ${chatMetaSummaries.length} meta-summar${chatMetaSummaries.length > 1 ? 'ies' : 'y'} to context with enhanced visibility`);

        const metaSummariesContext = chatMetaSummaries.map((ms, idx) =>
          `📊 Meta-Summary #${idx + 1}: "${ms.title}"\n\n${ms.content}`
        ).join('\n\n' + '─'.repeat(50) + '\n\n');

        const metaSummaryMessage = {
          role: "system",
          content: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔔 CRITICAL: ATTACHED META-SUMMARIES AVAILABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The user has attached ${chatMetaSummaries.length} meta-summar${chatMetaSummaries.length > 1 ? 'ies' : 'y'} to this conversation.
Meta-summaries are synthesized information from multiple notes.
YOU HAVE COMPLETE ACCESS to the full content of these meta-summaries.

${metaSummariesContext}

${'─'.repeat(50)}

📋 INSTRUCTIONS FOR USING THESE META-SUMMARIES:

✅ DO:
- Reference the meta-summary content directly in your responses
- Use this synthesized information to inform your answers
- Suggest actions: quiz questions, study plans, project ideas
- Quote specific parts when relevant

❌ DO NOT:
- Say you cannot access attachments or files
- Claim you need the content to be pasted
- Ignore this information when answering questions

The meta-summaries are provided in FULL above. Use them to inform your responses.`
        };

        // Insert meta-summary context after note context (or at position 1 if no notes)
        const insertPosition = chatNotes.length > 0 ? 2 : 1;
        messages.splice(insertPosition, 0, metaSummaryMessage);

        console.log(`Meta-summary context inserted at position ${insertPosition}`);
      }
    } else {
      // System prompt for chats without a chatId
      console.log('=== BUILDING SYSTEM PROMPT FROM PERSONA (no chatId) ===');

      // Use persona prompt directly - no base layer
      const personaPrompt = await getPersonaSystemPrompt(persona);
      let systemPrompt = personaPrompt || 'You are a helpful assistant.';
      console.log(`Using ${persona} persona prompt directly`);

      // Add user context from profile
      console.log(`[ChatHandler] (no chatId) Attempting to add user context for userId: ${userId || 'null'}`);
      if (userId) {
        try {
          const userContext = await getUserContextPrompt(userId);
          if (userContext) {
            systemPrompt += `\n${userContext}`;
            console.log('[ChatHandler] ✓ User context added to system prompt (no chatId path)');
            console.log('[ChatHandler] User context length:', userContext.length, 'characters');
          } else {
            console.log('[ChatHandler] ⚠️ getUserContextPrompt returned empty string (no chatId path)');
          }
        } catch (contextError) {
          console.error('[ChatHandler] ⚠️ Error getting user context (no chatId path):', contextError);
        }
      } else {
        console.log('[ChatHandler] ⚠️ No userId available, skipping user context (no chatId path)');
      }

      // Enhance system prompt with web search capabilities
      if (enableWebSearch) {
        systemPrompt += '\n\nYou have access to web search results that will be provided when needed. ' +
          'When using information from search results, cite sources using inline markdown links like [descriptive text](url). ' +
          'Embed links naturally in your response text. ' +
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

    // PHASE 2 OPTIMIZATION: Smart Summarization
    // Skip summarization for code_tester to preserve exact code context
    let conversationSummary = null;
    if (chatId && persona !== 'code_tester') {
      console.log('=== PHASE 2: CHECKING FOR CONVERSATION SUMMARY ===');

      // Check if we need to generate a new summary
      if (await shouldGenerateSummary(chatId, adminClient)) {
        console.log('Summary threshold reached - generating new summary');
        const summaryStart = performance.now();
        conversationSummary = await generateConversationSummary(
          chatId,
          messages,
          adminClient
        );
        perfTimings.summarization = performance.now() - summaryStart;
        console.log(`⏱️ Conversation summarization took ${perfTimings.summarization.toFixed(0)}ms`);

        if (conversationSummary) {
          console.log(`New summary generated (${conversationSummary.length} chars)`);
        } else {
          console.log('Summary generation failed - will use existing summary or full history');
        }
      } else {
        // Use existing summary if available
        conversationSummary = await getActiveSummary(chatId, adminClient);

        if (conversationSummary) {
          console.log(`Using existing summary (${conversationSummary.length} chars)`);
        } else {
          console.log('No summary available - using full conversation history');
        }
      }

      // Build optimized message array if we have a summary
      if (conversationSummary) {
        console.log('Building optimized message array with summary');

        // Separate system messages from conversation messages
        const systemMessages = messages.filter(m => m.role === 'system');
        const conversationMessages = messages.filter(m => m.role === 'user' || m.role === 'assistant');

        // Keep only recent messages (last 15 exchanges = 30 messages)
        // CONSERVATIVE: Using 30 messages to ensure good context preservation
        const recentMessages = conversationMessages.slice(-30);

        // Build new message array: [system prompts, summary, recent messages]
        const optimizedMessages = [
          ...systemMessages,
          {
            role: 'system',
            content: `Previous conversation summary:\n\n${conversationSummary}\n\n---\n\nThe following are the most recent messages:`
          },
          ...recentMessages
        ];

        console.log(`Optimized: ${messages.length} → ${optimizedMessages.length} messages (${messages.length - optimizedMessages.length} messages summarized)`);
        messages = optimizedMessages;
      }
    }

    // PHASE 1 OPTIMIZATION: Enforce token budget before sending to OpenAI
    // Skip for code_tester to preserve exact code context
    const tokenBreakdownBefore = getTokenBreakdown(messages);
    console.log(`Token breakdown BEFORE budget: ${JSON.stringify(tokenBreakdownBefore)}`);

    if (persona !== 'code_tester') {
      messages = enforceTokenBudget(messages);
      console.log('Token budget enforced');
    } else {
      console.log('Token budget enforcement SKIPPED for code_tester persona - preserving full context');
    }

    const tokenBreakdownAfter = getTokenBreakdown(messages);
    console.log(`Token breakdown AFTER budget: ${JSON.stringify(tokenBreakdownAfter)}`);

    // Get user's AI model preference (only applies to code_tester persona)
    let aiModel: 'gpt' | 'claude' = 'gpt'; // Default to GPT for all personas

    if (persona === 'code_tester') {
      aiModel = await getUserAIModelPreference(userId);
      console.log(`Code tester persona - using ${aiModel.toUpperCase()} model based on user preference`);
    } else {
      console.log(`Using GPT for ${persona} persona (model selection only applies to code_tester)`);
    }

    // Get the chat completion from the selected AI service
    console.log(`Sending ${messages.length} messages to ${aiModel.toUpperCase()} for completion`);
    console.log("System messages content preview:");
    messages.filter(msg => msg.role === 'system').forEach((msg, i) => {
      console.log(`- System message ${i + 1}: ${msg.content.substring(0, 100)}...`);
    });

    const aiCallStart = performance.now();
    const response = aiModel === 'claude'
      ? await getClaudeChatCompletion(messages)
      : await getChatCompletion(messages, false, persona);
    perfTimings.aiCompletion = performance.now() - aiCallStart;

    console.log(`⏱️ AI completion (${aiModel.toUpperCase()}) took ${perfTimings.aiCompletion.toFixed(0)}ms`);
    console.log(`Received response from ${aiModel.toUpperCase()}`);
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

    // Log final performance summary
    const totalTime = performance.now() - perfStart;
    console.log(`\n⏱️ PERFORMANCE SUMMARY (Total: ${totalTime.toFixed(0)}ms):`);
    if (perfTimings.promptRefinement) console.log(`  - Prompt refinement: ${perfTimings.promptRefinement.toFixed(0)}ms`);
    if (perfTimings.webSearch) console.log(`  - Web search: ${perfTimings.webSearch.toFixed(0)}ms`);
    if (perfTimings.contextFetch) console.log(`  - Context fetch: ${perfTimings.contextFetch.toFixed(0)}ms`);
    if (perfTimings.summarization) console.log(`  - Summarization: ${perfTimings.summarization.toFixed(0)}ms`);
    if (perfTimings.aiCompletion) console.log(`  - AI completion: ${perfTimings.aiCompletion.toFixed(0)}ms`);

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

  // Extract user ID from authorization header
  const authHeader = req.headers.get('authorization');
  console.log('[ChatHandler] Authorization header present:', !!authHeader);
  const userId = extractUserIdFromRequest(authHeader);
  console.log("[ChatHandler] Extracted userId from JWT:", userId || 'none');

  // Parse the request body
  try {
    const {
      messages,
      chatId,
      noteIds,
      metaSummaryIds,
      isFirstMessage,
      contextAlreadySent,
      enableWebSearch,
      persona,
      // New streaming parameters
      stream = false,
      reasoningEffort = 'medium'
    } = await req.json();

    // Validate persona or use default
    const validPersona: PersonaType = ['general', 'developer', 'analyst', 'product_manager', 'tech_lead', 'decision_maker', 'code_tester'].includes(persona)
      ? persona
      : DEFAULT_PERSONA;

    // Validate reasoning effort
    const validReasoningEffort: 'minimal' | 'low' | 'medium' | 'high' =
      ['minimal', 'low', 'medium', 'high'].includes(reasoningEffort)
        ? reasoningEffort
        : 'medium';

    console.log("Chat request received with params:", {
      messageCount: messages.length,
      chatId: chatId || 'not provided',
      noteIdsCount: noteIds?.length || 0,
      metaSummaryIdsCount: metaSummaryIds?.length || 0,
      isFirstMessage: isFirstMessage || false,
      contextAlreadySent: contextAlreadySent || false,
      enableWebSearch: enableWebSearch || false,
      persona: validPersona,
      userId: userId || 'not provided',
      stream,
      reasoningEffort: validReasoningEffort
    });

    // Handle streaming requests for all personas
    if (stream) {
      console.log(`[ChatHandler] Streaming mode enabled for ${validPersona} persona`);

      // Build context messages for streaming
      let contextMessages = [...messages];

      // Add persona system prompt
      const personaPrompt = await getPersonaSystemPrompt(validPersona);
      if (personaPrompt) {
        contextMessages = [
          { role: 'system', content: personaPrompt },
          ...contextMessages
        ];
      }

      // Add user context if available
      if (userId) {
        try {
          const userContext = await getUserContextPrompt(userId);
          if (userContext) {
            contextMessages[0].content += `\n${userContext}`;
          }
        } catch (e) {
          console.error('[ChatHandler] Error getting user context for streaming:', e);
        }
      }

      // CRITICAL FIX: Add note context for streaming (same as non-streaming path)
      if (chatId) {
        try {
          // Fetch attached notes
          const chatNotes = await getNotesForChat(chatId);
          console.log(`[ChatHandler/Streaming] Found ${chatNotes.length} notes attached to chat ${chatId}`);

          if (chatNotes.length > 0) {
            const noteIndex = chatNotes.map((note, idx) =>
              `${idx + 1}. "${note.title}" - ${(note.content || note.summary || '').substring(0, 50)}...`
            ).join('\n');

            const notesContext = chatNotes.map((note, idx) => {
              const fullContent = note.content || note.summary || 'No content available';
              return `📄 Note #${idx + 1}: "${note.title}"\n\n${fullContent}`;
            }).join('\n\n' + '─'.repeat(50) + '\n\n');

            const noteContextMessage = {
              role: "system",
              content: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔔 CRITICAL: ATTACHED NOTES AVAILABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The user has attached ${chatNotes.length} note(s) to this conversation.
YOU HAVE COMPLETE ACCESS to the full content of these notes.

${notesContext}

${'─'.repeat(50)}

📋 INSTRUCTIONS FOR USING THESE NOTES:

${chatNotes.length > 1 ? `When the user refers to "the note" without specifying which one, ask them to clarify by showing this list:
${noteIndex}

` : ''}✅ CRITICAL REQUIREMENTS:
- If the user's query relates to the attached notes, you MUST quote or reference them in your response
- If the query is NOT related to the notes, briefly acknowledge they're available but explain they're not relevant to this specific query
- When using notes, start with: "Based on Note #X..." or quote directly
- When not using notes, respond with: "While your notes cover [topic], this query is about [different topic]..."

❌ DO NOT:
- Say you cannot access attachments or files
- Claim you need the content to be pasted
- Ignore relevant note information when answering related questions
- Force note references when the query is unrelated

The notes are provided in FULL above. Use them naturally when relevant.`
            };

            contextMessages.splice(1, 0, noteContextMessage);
            console.log(`[ChatHandler/Streaming] Note context inserted at position 1`);

            // DUAL-POSITION INJECTION: Add reminder before user's latest message (combat "Lost in the Middle")
            const userMessageIndices = contextMessages
              .map((msg, idx) => msg.role === 'user' ? idx : -1)
              .filter(idx => idx !== -1);

            if (userMessageIndices.length > 0) {
              const lastUserIndex = userMessageIndices[userMessageIndices.length - 1];

              const reminderMessage = {
                role: "system",
                content: `📌 REMINDER: ${chatNotes.length} note(s) are attached to this conversation (see above for full content). Use them if relevant to the user's query.`
              };

              contextMessages.splice(lastUserIndex, 0, reminderMessage);
              console.log(`[ChatHandler/Streaming] Note reminder inserted at position ${lastUserIndex} (before user's latest message) for attention boost`);
            }
          }

          // Fetch attached meta-summaries
          const chatMetaSummaries = await getMetaSummariesForChat(chatId);
          console.log(`[ChatHandler/Streaming] Found ${chatMetaSummaries.length} meta-summaries attached to chat ${chatId}`);

          if (chatMetaSummaries.length > 0) {
            const metaSummariesContext = chatMetaSummaries.map((ms, idx) =>
              `📊 Meta-Summary #${idx + 1}: "${ms.title}"\n\n${ms.content}`
            ).join('\n\n' + '─'.repeat(50) + '\n\n');

            const metaSummaryMessage = {
              role: "system",
              content: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔔 CRITICAL: ATTACHED META-SUMMARIES AVAILABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The user has attached ${chatMetaSummaries.length} meta-summar${chatMetaSummaries.length > 1 ? 'ies' : 'y'} to this conversation.
Meta-summaries are synthesized information from multiple notes.
YOU HAVE COMPLETE ACCESS to the full content of these meta-summaries.

${metaSummariesContext}

${'─'.repeat(50)}

📋 INSTRUCTIONS FOR USING THESE META-SUMMARIES:

✅ DO:
- Reference the meta-summary content directly in your responses
- Use this synthesized information to inform your answers
- Suggest actions: quiz questions, study plans, project ideas
- Quote specific parts when relevant

❌ DO NOT:
- Say you cannot access attachments or files
- Claim you need the content to be pasted
- Ignore this information when answering questions

The meta-summaries are provided in FULL above. Use them to inform your responses.`
            };

            const insertPosition = chatNotes.length > 0 ? 2 : 1;
            contextMessages.splice(insertPosition, 0, metaSummaryMessage);
            console.log(`[ChatHandler/Streaming] Meta-summary context inserted at position ${insertPosition}`);
          }
        } catch (contextError) {
          console.error('[ChatHandler/Streaming] Error fetching note/meta-summary context:', contextError);
        }
      }

      // ===== WEB SEARCH LOGIC FOR STREAMING PATH =====
      // Get user's web search auto-detect preference
      const autoDetectSearchIntent = await getWebSearchAutoDetectPreference(userId);
      console.log(`[Streaming] Web search auto-detect preference: ${autoDetectSearchIntent}`);
      console.log(`[Streaming] enableWebSearch parameter: ${enableWebSearch}`);

      let searchQuery = null;
      let searchResults = null;
      let performSearch = enableWebSearch ?? false; // Default to false if undefined

      // DEBUG: Log initial state
      console.log(`🔍 [Streaming/DEBUG] Initial state:`, {
        enableWebSearch,
        enableWebSearchType: typeof enableWebSearch,
        performSearch,
        autoDetectSearchIntent,
        messagesCount: messages.length
      });

      // Only run auto-detect if enableWebSearch is undefined (not explicitly set by toggle)
      if (enableWebSearch === undefined && autoDetectSearchIntent && messages.length > 0) {
        const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
        if (lastUserMessage) {
          console.log(`[Streaming] Auto-detect enabled. Checking search intent in last message`);
          if (detectSearchIntent(lastUserMessage.content)) {
            console.log('[Streaming] Search intent detected');
            performSearch = true;
            searchQuery = extractSearchQuery(lastUserMessage.content);
            console.log(`[Streaming] Extracted search query: "${searchQuery}"`);
          } else {
            console.log('[Streaming] No search intent detected');
          }
        }
      } else if (enableWebSearch === false) {
        console.log('[Streaming] Toggle is explicitly OFF - web search disabled');
        performSearch = false;
      } else if (enableWebSearch === true && messages.length > 0) {
        // If web search is explicitly enabled, extract the query
        const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
        if (lastUserMessage) {
          searchQuery = extractSearchQuery(lastUserMessage.content);
          console.log(`[Streaming] Extracted search query from enabled search: "${searchQuery}"`);
        }
      }

      // DEBUG: Log final state before search decision
      console.log(`🔍 [Streaming/DEBUG] Final state:`, {
        performSearch,
        performSearchType: typeof performSearch,
        searchQuery,
        willCallBrave: !!(performSearch && searchQuery),
        searchResultsFound: searchResults?.web?.results?.length || 0
      });

      // Perform web search if needed
      if (performSearch && searchQuery) {
        try {
          console.log(`[Streaming] Performing web search for query: "${searchQuery}"`);
          searchResults = await fetchBraveSearchResults(searchQuery);
          console.log(`[Streaming] Search completed with ${searchResults?.web?.results?.length || 0} results`);

          if (searchResults?.web?.results?.length > 0) {
            // Format search results and add to context
            const formattedResults = formatSearchResultsForPrompt(searchResults);
            contextMessages.push({
              role: 'system',
              content: `Web search results for "${searchQuery}":\n\n${formattedResults}`
            });
            console.log('[Streaming] Search results added to context');
          }
        } catch (searchError) {
          console.error('[Streaming] Error performing web search:', searchError);
          // Continue without search results
        }
      }
      // ===== END OF WEB SEARCH LOGIC =====

      // Return streaming response with persona-specific configuration
      return createStreamingResponse(contextMessages, {
        reasoningEffort: validPersona === 'code_tester' ? validReasoningEffort : undefined,
        persona: validPersona
      });
    }

    // Process the chat completion (non-streaming)
    const result = await handleChatCompletion({
      messages,
      chatId,
      noteIds,
      metaSummaryIds,
      isFirstMessage,
      contextAlreadySent,
      enableWebSearch,
      persona: validPersona,
      userId,
      reasoningEffort: validReasoningEffort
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
