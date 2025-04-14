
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
      promptFirstFewWords: promptData.content.substring(0, 200) + "...",
      wholePrompt: promptData.content // Log the entire prompt for debugging
    });
    
    return promptData.content;
  } catch (error) {
    console.error(`[PROMPT SERVICE] Unexpected error fetching system prompt:`, error);
    console.log(`[PROMPT SERVICE] Using default system prompt due to unexpected error`);
    return DEFAULT_SUMMARIZATION_PROMPT;
  }
}

// These functions are no longer used, but kept for backward compatibility
// They will be removed in code simplification phase 2
export function getFormattingInstructions(): string {
  console.log(`[PROMPT SERVICE] WARNING: getFormattingInstructions() called but no longer used`);
  return "";
}

export function getLanguageInstructions(language: string): {
  languageInstruction: string;
  directionInstruction: string;
  isRTL: boolean;
} {
  console.log(`[PROMPT SERVICE] WARNING: getLanguageInstructions() called but no longer used`);
  const isRTL = ['he', 'ar', 'fa', 'ur'].includes(language);
  return { 
    languageInstruction: "", 
    directionInstruction: "", 
    isRTL 
  };
}
