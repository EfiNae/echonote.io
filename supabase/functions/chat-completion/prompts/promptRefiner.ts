/**
 * Prompt Refiner (Layer 1 of Two-Layer Prompting)
 *
 * Transforms casual user input into professional, LLM-optimized prompts.
 * Uses web search to gather current best practices and terminology,
 * then rewrites using domain-specific professional language.
 */

import { PersonaType, getPersona, getRefinerKeywords } from '../services/personaService.ts';
import { fetchBraveSearchResults } from '../services/braveSearchService.ts';
import { getChatCompletion } from '../services/openaiService.ts';

const MIN_PROMPT_LENGTH_FOR_REFINEMENT = 10; // Don't refine very short prompts
const MAX_SEARCH_RESULTS = 3;

/**
 * Check if a prompt should be refined
 * Skip refinement for very short or simple prompts
 */
function shouldRefinePrompt(userMessage: string, persona: PersonaType): boolean {
  // Don't refine for general persona (no specialization)
  if (persona === 'general') {
    console.log('Skipping refinement: general persona');
    return false;
  }

  // Don't refine very short prompts
  if (userMessage.trim().length < MIN_PROMPT_LENGTH_FOR_REFINEMENT) {
    console.log('Skipping refinement: prompt too short');
    return false;
  }

  // Don't refine simple greetings or acknowledgments
  const simplePatterns = [
    /^(hi|hello|hey|thanks|thank you|ok|okay|yes|no|sure)\b/i,
    /^(got it|understood|makes sense)\b/i
  ];

  for (const pattern of simplePatterns) {
    if (pattern.test(userMessage.trim())) {
      console.log('Skipping refinement: simple greeting/acknowledgment');
      return false;
    }
  }

  return true;
}

/**
 * Build a search query for best practices based on user message and persona
 */
async function buildSearchQuery(userMessage: string, persona: PersonaType): Promise<string> {
  const personaData = await getPersona(persona);
  const keywords = await getRefinerKeywords(persona);

  // Extract key terms from user message (simple extraction)
  const messageLower = userMessage.toLowerCase();

  // Find which refiner keywords appear in the message
  const matchedKeywords = keywords.filter(kw => messageLower.includes(kw.toLowerCase()));

  // Build search query
  let searchQuery = '';

  // Use persona's best practices as context
  if (personaData.bestPractices.length > 0) {
    const relevantPractice = personaData.bestPractices[0];
    searchQuery = `${relevantPractice} best practices 2024 2025`;
  }

  // If specific keywords matched, make search more specific
  if (matchedKeywords.length > 0) {
    searchQuery = `${matchedKeywords[0]} ${personaData.focusAreas[0]} best practices`;
  }

  // Fallback: use persona name + user message keywords
  if (!searchQuery) {
    // Extract first meaningful words from user message
    const words = userMessage.split(/\s+/).slice(0, 5).join(' ');
    searchQuery = `${personaData.name} ${words} best practices`;
  }

  console.log('Built search query:', searchQuery);
  return searchQuery;
}

/**
 * Format search results into a context string for the refiner prompt
 */
function formatSearchContext(searchResults: any): string {
  if (!searchResults?.web?.results || searchResults.web.results.length === 0) {
    return '';
  }

  const results = searchResults.web.results.slice(0, MAX_SEARCH_RESULTS);
  let context = 'Current best practices and terminology from web search:\n\n';

  results.forEach((result: any, index: number) => {
    context += `${index + 1}. ${result.title}\n`;
    if (result.description) {
      context += `   ${result.description}\n`;
    }
    context += '\n';
  });

  return context;
}

/**
 * Get the refiner system prompt for a specific persona
 */
async function getRefinerSystemPrompt(persona: PersonaType): Promise<string> {
  const personaData = await getPersona(persona);

  return `You are a prompt refinement specialist for the ${personaData.name} domain.

Your task is to transform casual user requests into professional, well-structured prompts that will yield better results from an AI assistant.

## Your Role
- Take the user's informal request and rewrite it using professional ${personaData.name.toLowerCase()} terminology
- Identify what the user is really trying to achieve
- Add specific, actionable details that a ${personaData.name.toLowerCase()} would expect
- Use current industry best practices and standard terminology

## Domain Focus Areas
${personaData.focusAreas.map(f => `- ${f}`).join('\n')}

## Best Practices to Apply
${personaData.bestPractices.map(bp => `- ${bp}`).join('\n')}

## Output Format
Return ONLY the refined prompt text. Do not include any explanations, prefixes like "Refined prompt:", or meta-commentary.
The output should be ready to use directly as a prompt.

## Guidelines
1. Preserve the user's intent completely
2. Add professional terminology where appropriate
3. Make the request more specific and actionable
4. Keep it concise but comprehensive
5. Do NOT change the scope - only improve the wording and structure`;
}

/**
 * Refine a user prompt using web search context and LLM rewriting
 *
 * @param userMessage - The original user message
 * @param persona - The selected persona type
 * @returns Refined prompt string, or original message if refinement fails/skips
 */
export async function refineUserPrompt(
  userMessage: string,
  persona: PersonaType
): Promise<{ refined: string; wasRefined: boolean; searchContext: string | null }> {
  console.log('=== PROMPT REFINER START ===');
  console.log('Original message:', userMessage.substring(0, 100) + (userMessage.length > 100 ? '...' : ''));
  console.log('Persona:', persona);

  // Check if we should refine this prompt
  if (!shouldRefinePrompt(userMessage, persona)) {
    return {
      refined: userMessage,
      wasRefined: false,
      searchContext: null
    };
  }

  try {
    // Step 1: Build and execute search query for best practices
    let searchContext = '';
    try {
      const searchQuery = await buildSearchQuery(userMessage, persona);
      console.log('Executing web search for best practices...');

      const searchResults = await fetchBraveSearchResults(searchQuery, MAX_SEARCH_RESULTS);
      searchContext = formatSearchContext(searchResults);

      if (searchContext) {
        console.log('Got search context:', searchContext.substring(0, 200) + '...');
      } else {
        console.log('No search results found, proceeding without web context');
      }
    } catch (searchError) {
      console.error('Web search failed, proceeding without search context:', searchError);
      // Continue without search context - we can still refine
    }

    // Step 2: Build the refiner prompt
    const refinerSystemPrompt = await getRefinerSystemPrompt(persona);

    let userPromptForRefiner = `Please refine this request and format it to request step-by-step reasoning:

"${userMessage}"

IMPORTANT: After refining the request, append this formatting instruction:

"Please structure your response with your thinking process first, then your answer:
[THINKING]
Step 1: [brief explanation]
Step 2: [brief explanation]
Step 3: [brief explanation]
[/THINKING]

Then provide your complete answer below."`;

    if (searchContext) {
      userPromptForRefiner += `\n\n${searchContext}\n\nUse the above best practices to inform your refinement.`;
    }

    // Step 3: Call LLM to refine the prompt
    console.log('Calling LLM to refine prompt...');

    const messages = [
      { role: 'system', content: refinerSystemPrompt },
      { role: 'user', content: userPromptForRefiner }
    ];

    const refinedPrompt = await getChatCompletion(messages, false);

    // Validate the refined prompt
    if (!refinedPrompt || refinedPrompt.trim().length === 0) {
      console.log('Refinement returned empty, using original');
      return {
        refined: userMessage,
        wasRefined: false,
        searchContext: null
      };
    }

    // Clean up the refined prompt (remove any "Refined prompt:" prefix if present)
    let cleanedRefinedPrompt = refinedPrompt.trim();
    const prefixPatterns = [
      /^refined prompt:\s*/i,
      /^here'?s? the refined (prompt|request):\s*/i,
      /^here'?s? (a|the) refined version:\s*/i
    ];

    for (const pattern of prefixPatterns) {
      cleanedRefinedPrompt = cleanedRefinedPrompt.replace(pattern, '');
    }

    // Remove surrounding quotes if the entire response is quoted
    if (cleanedRefinedPrompt.startsWith('"') && cleanedRefinedPrompt.endsWith('"')) {
      cleanedRefinedPrompt = cleanedRefinedPrompt.slice(1, -1);
    }

    console.log('Refined prompt:', cleanedRefinedPrompt.substring(0, 200) + (cleanedRefinedPrompt.length > 200 ? '...' : ''));
    console.log('=== PROMPT REFINER END ===');

    return {
      refined: cleanedRefinedPrompt,
      wasRefined: true,
      searchContext: searchContext || null
    };

  } catch (error) {
    console.error('Prompt refinement failed:', error);
    // Return original message on any error
    return {
      refined: userMessage,
      wasRefined: false,
      searchContext: null
    };
  }
}

/**
 * Check if prompt refinement is enabled for a persona
 * Can be used to conditionally enable/disable refinement
 */
export function isRefinementEnabled(persona: PersonaType): boolean {
  // Refinement is enabled for all specialized personas
  return persona !== 'general';
}
