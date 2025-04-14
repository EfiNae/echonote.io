
import { supabaseClient } from './supabaseClient.ts';

export async function getSystemPrompt(promptId: string): Promise<string> {
  try {
    console.log(`Fetching system prompt with ID: "${promptId}"`);
    
    // First try the exact ID that was passed
    try {
      let { data, error } = await supabaseClient
        .from('system_prompts')
        .select('content')
        .eq('id', promptId)
        .maybeSingle();

      // If not found with the exact ID, try the standardized ID format
      if (error || !data) {
        console.log(`No prompt found with ID "${promptId}", trying "meta_summary_generation"...`);
        
        // Try the standard ID format
        ({ data, error } = await supabaseClient
          .from('system_prompts')
          .select('content')
          .eq('id', 'meta_summary_generation')
          .maybeSingle());
      }

      // If still not found, try another alternative ID format
      if (error || !data) {
        console.log('Trying alternative ID format "meta-summary"...');
        
        ({ data, error } = await supabaseClient
          .from('system_prompts')
          .select('content')
          .eq('id', 'meta-summary')
          .maybeSingle());
      }

      if (error || !data || !data.content) {
        console.warn(`No prompt found with any attempted IDs. Using fallback prompt.`);
        return getFallbackPrompt();
      }

      console.log(`Successfully retrieved system prompt (${data.content.length} chars)`);
      return data.content;
    } catch (dbError) {
      console.error("Database error in getSystemPrompt:", dbError);
      console.warn("Using fallback prompt due to database error");
      return getFallbackPrompt();
    }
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
