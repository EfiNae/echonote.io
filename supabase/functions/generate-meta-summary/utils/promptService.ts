
import { supabaseClient } from "./supabaseClient.ts";

// Default system prompt to use only if database fetch fails completely
const DEFAULT_META_SUMMARY_PROMPT = 
  `You are a Meta-Summary generator. Your task is to produce a comprehensive, well-organized synthesis of multiple summaries.
  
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
10. Follow proper markdown formatting for clarity and readability.`;

export async function getSystemPrompt(promptId: string = 'meta_summary_generation'): Promise<string> {
  try {
    console.log(`Fetching system prompt '${promptId}' from database...`);
    
    // Direct query for the exact prompt ID
    const { data, error } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', promptId)
      .single();
    
    if (error) {
      console.error(`Error fetching system prompt '${promptId}':`, error.message);
      throw new Error(`Failed to retrieve prompt: ${error.message}`);
    }
    
    if (!data?.content) {
      console.error(`No content found for prompt '${promptId}'`);
      throw new Error(`No content found for prompt '${promptId}'`);
    }
    
    console.log(`Successfully retrieved prompt '${promptId}' from database (${data.content.length} chars)`);
    console.log(`PROMPT_CONTENT_PREVIEW: ${data.content.substring(0, 100)}...`);
    console.log(`PROMPT_CONTENT_FULL: ${data.content}`);
    
    return data.content;
  } catch (error) {
    console.error("Critical error in getSystemPrompt:", error);
    // Only use default as last resort
    console.warn("CRITICAL: Using default meta-summary prompt due to database error");
    return DEFAULT_META_SUMMARY_PROMPT;
  }
}
