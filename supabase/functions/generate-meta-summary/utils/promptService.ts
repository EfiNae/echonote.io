
import { supabaseClient } from './supabaseClient.ts';

export async function getSystemPrompt(promptId: string): Promise<string> {
  try {
    console.log(`Fetching system prompt with ID: "${promptId}"`);
    
    // List of IDs to try in order of preference
    const promptIdsToTry = [
      promptId,
      'meta_summary_generation',
      'meta-summary',
      'meta_summary',
      'summary'
    ];
    
    // Try each ID in order until one works
    for (const id of promptIdsToTry) {
      try {
        console.log(`Trying to fetch prompt with ID: "${id}"`);
        
        const { data, error } = await supabaseClient
          .from('system_prompts')
          .select('content')
          .eq('id', id)
          .maybeSingle();
          
        if (error) {
          console.warn(`Error fetching prompt with ID "${id}":`, error.message);
          continue;
        }
        
        if (data && data.content) {
          console.log(`Successfully retrieved system prompt with ID "${id}" (${data.content.length} chars)`);
          return data.content;
        }
        
        console.log(`No content found for prompt ID "${id}", trying next ID...`);
      } catch (err) {
        console.warn(`Exception when fetching prompt with ID "${id}":`, err);
        // Continue to next ID
      }
    }
    
    // If we got here, none of the IDs worked
    console.warn(`No prompt found with any attempted IDs. Using fallback prompt.`);
    return getFallbackPrompt();
  } catch (error) {
    console.error('Critical error in getSystemPrompt:', error);
    console.warn('Using fallback prompt due to exception.');
    return getFallbackPrompt();
  }
}

function getFallbackPrompt(): string {
  return `You are a Meta-Summary generator. Your task is to produce a comprehensive, well-organized synthesis of multiple summaries. 

INSTRUCTIONS:
1. Analyze connections between the content and identify main themes.
2. Create a cohesive narrative that captures all key insights.
3. Structure your output with clear section headers using markdown (# for main headers, ## for subheaders).
4. Use bullet points (•) for listing items within sections.
5. Bold important terms or phrases using **bold text** markdown.
6. Maintain the same level of detail and formality as the input summaries.
7. Preserve important technical details, statistics, and key quotes.
8. Ensure your formatting is consistent throughout the document.
9. Create a comprehensive summary that captures ALL key points from the summaries.
10. Follow proper markdown formatting for clarity and readability.

The output should be structured with clear sections, bullet points where appropriate, and maintain the same level of detail and formality as the input summaries.`;
}
