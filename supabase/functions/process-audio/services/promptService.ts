
/**
 * Returns a system prompt for the specified purpose
 * @param promptType The type of prompt to retrieve
 * @returns The system prompt string
 */
export async function getSystemPrompt(promptType: string): Promise<string> {
  try {
    console.log(`Attempting to fetch ${promptType} prompt from database...`);
    
    // Import and initialize Supabase client
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.39.3');
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || '';
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || '';
    
    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase credentials: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set");
      throw new Error("Missing Supabase credentials");
    }
    
    // Create client with explicit options and no auth persistence
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
    
    console.log(`Initialized Supabase client, fetching prompt with id: "${promptType}"`);
    
    // Direct query for the exact prompt ID - no fallbacks
    const result = await supabase
      .from('system_prompts')
      .select('content')
      .eq('id', promptType)
      .single();
    
    if (result.error) {
      console.error(`Error fetching system prompt '${promptType}':`, result.error.message);
      throw new Error(`Failed to retrieve prompt: ${result.error.message}`);
    }
    
    if (!result.data?.content) {
      console.error(`No content found for prompt '${promptType}'`);
      throw new Error(`No content found for prompt '${promptType}'`);
    }
    
    console.log(`Successfully retrieved prompt '${promptType}' from database (${result.data.content.length} chars)`);
    console.log(`PROMPT_CONTENT_PREVIEW: ${result.data.content.substring(0, 100)}...`);
    console.log(`PROMPT_CONTENT_FULL: ${result.data.content}`);
    
    return result.data.content;
  } catch (error) {
    console.error("Critical error in getSystemPrompt:", error);
    // Return a basic prompt as a fallback for critical errors
    return getFallbackPrompt(promptType);
  }
}

/**
 * Provides a fallback prompt if database retrieval fails
 * @param promptType The type of prompt to get fallback for
 * @returns Fallback prompt string
 */
function getFallbackPrompt(promptType: string): string {
  console.log(`Using fallback prompt for type: ${promptType}`);
  
  if (promptType === "summary") {
    return `You are an expert note-taker who creates concise and well-structured summaries of meetings, lectures, and conversations.

Your task is to:
1. Create a clear, descriptive TITLE for this audio transcription (keep it under 10 words)
2. Generate a COMPREHENSIVE SUMMARY with bullet points of the key information, insights, and action items
3. Organize the information in a logical way, using headings to group related content
4. The input may contain samples from different parts of a longer recording - integrate this information cohesively
5. Ensure ALL important topics from ALL sections are represented in your summary

Format your response exactly like this:
TITLE: [Your suggested title here]

SUMMARY:
[Your structured summary with clear section headings and bullet points]

VERY IMPORTANT: This is a long recording that has been sampled. Each [SECTION X] represents a different part of the recording. Make sure your summary covers ALL the key points from ALL sections, maintaining a comprehensive overview of the entire content.`;
  }
  
  if (promptType === "meta_summary_generation" || promptType === "meta-summary") {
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
10. Follow proper markdown formatting for clarity and readability.`;
  }
  
  if (promptType === "title_generation") {
    return `Generate a concise, descriptive title for the transcription that captures its main topic and purpose. The title should be 5-8 words long.`;
  }
  
  // Default general-purpose prompt
  return `You are a helpful assistant. Please analyze the provided text and create a concise summary.`;
}
