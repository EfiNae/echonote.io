
/**
 * Returns a system prompt for the specified purpose
 * @param promptType The type of prompt to retrieve
 * @returns The system prompt string
 */
export async function getSystemPrompt(promptType: string): Promise<string> {
  // For simplicity, we're using a hardcoded prompt
  // In a production environment, these would be stored in a database
  try {
    console.log(`Attempting to fetch ${promptType} prompt...`);
    
    // First try to fetch from database, catching any errors
    try {
      // Import and initialize Supabase client with consistent approach
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.39.3');
      const supabaseUrl = Deno.env.get("SUPABASE_URL") || '';
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || '';
      
      if (!supabaseUrl || !supabaseKey) {
        console.warn("Missing Supabase credentials, using fallback prompt");
        return getFallbackPrompt(promptType);
      }
      
      // Create client with explicit options and no auth persistence
      const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        }
      });
      
      console.log(`Initialized Supabase client, fetching prompt with id: "${promptType}"`);
      
      // Try different prompt IDs if the specific one isn't found
      let promptData = null;
      let promptError = null;
      
      // First try with the exact ID
      const result = await supabase
        .from('system_prompts')
        .select('content')
        .eq('id', promptType)
        .maybeSingle();
      
      promptData = result.data;
      promptError = result.error;
      
      // If not found, try with standardized ID
      if (!promptData && promptType !== 'summary') {
        console.log(`No prompt found with ID "${promptType}", trying "summary" as fallback...`);
        
        const fallbackResult = await supabase
          .from('system_prompts')
          .select('content')
          .eq('id', 'summary')
          .maybeSingle();
          
        promptData = fallbackResult.data;
        promptError = fallbackResult.error;
      }
      
      // Also try with "summarization" as another fallback
      if (!promptData && promptType !== 'summarization') {
        console.log(`Still no prompt found, trying "summarization" as final fallback...`);
        
        const finalFallbackResult = await supabase
          .from('system_prompts')
          .select('content')
          .eq('id', 'summarization')
          .maybeSingle();
          
        promptData = finalFallbackResult.data;
        promptError = finalFallbackResult.error;
      }
      
      if (promptError) {
        console.error(`Database error when fetching prompt: ${promptError.message}`, promptError);
        throw new Error(`Database error: ${promptError.message}`);
      }
      
      if (promptData?.content) {
        console.log(`Successfully retrieved prompt with ${promptData.content.length} chars`);
        return promptData.content;
      } else {
        console.warn(`No prompt found with any attempted IDs, using fallback`);
      }
    } catch (dbError) {
      console.error("Error fetching prompt from database:", dbError);
      console.warn("Using fallback prompt due to database error");
    }
    
    // If we're still here, we need to use the fallback
    return getFallbackPrompt(promptType);
  } catch (error) {
    console.error("Critical error in getSystemPrompt:", error);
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

