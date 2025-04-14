
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

// Default system prompt to use only if database fetch fails completely
const DEFAULT_SUMMARIZATION_PROMPT = 
  "You are an AI assistant that summarizes transcribed text into key points. Format the summary as structured notes with key concepts, decisions, action items, and important discussion points.";

export async function getSystemPrompt(promptId: string = 'summarization'): Promise<string> {
  try {
    console.log(`Fetching system prompt '${promptId}' from database...`);
    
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
    
    console.log(`Initialized Supabase client for promptId: "${promptId}"`);
    
    // Direct query for the exact prompt ID - no fallbacks
    const result = await supabase
      .from('system_prompts')
      .select('content')
      .eq('id', promptId)
      .single();
    
    if (result.error) {
      console.error(`Error fetching system prompt '${promptId}':`, result.error.message);
      throw new Error(`Failed to retrieve prompt: ${result.error.message}`);
    }
    
    if (!result.data?.content) {
      console.error(`No content found for prompt '${promptId}'`);
      throw new Error(`No content found for prompt '${promptId}'`);
    }
    
    console.log(`Successfully retrieved prompt '${promptId}' from database (${result.data.content.length} chars)`);
    console.log(`PROMPT_CONTENT_PREVIEW: ${result.data.content.substring(0, 100)}...`);
    console.log(`PROMPT_CONTENT_LENGTH: ${result.data.content.length} characters`);
    
    return result.data.content;
  } catch (error) {
    console.error("Critical error in getSystemPrompt:", error);
    // Only use default as last resort
    console.warn("CRITICAL: Using default system prompt due to database error");
    return DEFAULT_SUMMARIZATION_PROMPT;
  }
}

export function getFormattingInstructions(): string {
  return `
Follow these formatting rules strictly:
1. Organize the summary into distinct sections with clear headers.
2. Each section should have a descriptive title followed by bullet points.
3. Use bullet points (•) for all list items.
4. Keep related information grouped under the same section.
5. Make sections for different topics or aspects discussed.
6. Bold important terms or phrases using ** or __ markdown.
7. Use a hierarchical structure with main points and sub-points where appropriate.
8. Format is CRITICAL - maintain consistent spacing and indentation.
9. Create a COMPREHENSIVE summary that captures ALL key points from the transcription.
10. DO NOT truncate your response - ensure all relevant information is captured and formatted properly.
11. NEVER EVER end a section abruptly - always complete your thoughts and sections.
12. CRITICALLY IMPORTANT: if you don't have enough tokens to complete the summary properly, shorten it but make sure it remains complete and well-structured.
`;
}

export function getLanguageInstructions(language: string): {
  languageInstruction: string;
  directionInstruction: string;
  isRTL: boolean;
} {
  const languageInstruction = `You MUST provide your summary in ${language} language ONLY. DO NOT translate to English.`;
  
  // Determine if it's RTL language
  const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
  const isRTL = rtlLanguages.includes(language);
  const directionInstruction = isRTL ? "Format the text for right-to-left reading." : "";
  
  return { languageInstruction, directionInstruction, isRTL };
}
