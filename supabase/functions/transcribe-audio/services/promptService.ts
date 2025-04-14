
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.5.0';

// Initialize Supabase client
const supabaseUrl = Deno.env.get("SUPABASE_URL") || '';
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || '';
const supabase = createClient(supabaseUrl, supabaseKey);

// Default system prompt to use if database fetch fails
const DEFAULT_SUMMARIZATION_PROMPT = 
  "You are an AI assistant that summarizes transcribed text into key points. Format the summary as structured notes with key concepts, decisions, action items, and important discussion points.";

export async function getSystemPrompt(promptId: string = 'summarization'): Promise<string> {
  try {
    console.log(`[PROMPT SERVICE] Attempting to fetch system prompt '${promptId}' from database`);
    console.log(`[PROMPT SERVICE] Database URL: ${supabaseUrl.substring(0, 20)}...`); // Partially hide URL
    
    // Fetch the prompt with detailed logging
    const { data: promptData, error: promptError } = await supabase
      .from('system_prompts')
      .select('content, id')
      .eq('id', promptId)
      .maybeSingle();
    
    console.log(`[PROMPT SERVICE] Database query result:`, {
      hasPromptData: !!promptData,
      hasPromptError: !!promptError
    });
    
    if (promptError) {
      console.error(`[PROMPT SERVICE] Error fetching system prompt:`, promptError.message);
      console.log(`[PROMPT SERVICE] Using default system prompt due to database error`);
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    if (!promptData) {
      console.warn(`[PROMPT SERVICE] No prompt found with ID '${promptId}'`);
      console.log(`[PROMPT SERVICE] Using default system prompt due to missing prompt record`);
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    if (!promptData.content || promptData.content.trim() === '') {
      console.warn(`[PROMPT SERVICE] System prompt '${promptId}' exists but has empty content`);
      console.log(`[PROMPT SERVICE] Using default system prompt due to empty content`);
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    console.log(`[PROMPT SERVICE] Successfully retrieved system prompt:`, {
      promptId,
      promptLength: promptData.content.length,
      promptFirstFewWords: promptData.content.substring(0, 200) + "..."
    });
    
    return promptData.content;
  } catch (error) {
    console.error(`[PROMPT SERVICE] Unexpected error fetching system prompt:`, error);
    console.log(`[PROMPT SERVICE] Using default system prompt due to unexpected error`);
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
