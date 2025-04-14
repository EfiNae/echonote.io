
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.5.0';

// Initialize Supabase client
const supabaseUrl = Deno.env.get("SUPABASE_URL") || '';
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || '';
const supabase = createClient(supabaseUrl, supabaseKey);

// Default system prompt to use if database fetch fails
const DEFAULT_SUMMARIZATION_PROMPT = 
  "You are an AI assistant that summarizes transcribed text into key points. Format the summary as structured notes with key concepts, decisions, action items, and important discussion points.";

export async function getSystemPrompt(promptId: string = 'summarization', language: string = 'en'): Promise<string> {
  try {
    console.log(`[PROMPT SERVICE] Attempting to fetch system prompt '${promptId}' from database for language '${language}'`);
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
      return addLanguageInstruction(DEFAULT_SUMMARIZATION_PROMPT, language);
    }
    
    if (!promptData) {
      console.warn(`[PROMPT SERVICE] No prompt found with ID '${promptId}'`);
      console.log(`[PROMPT SERVICE] Using default system prompt due to missing prompt record`);
      return addLanguageInstruction(DEFAULT_SUMMARIZATION_PROMPT, language);
    }
    
    if (!promptData.content || promptData.content.trim() === '') {
      console.warn(`[PROMPT SERVICE] System prompt '${promptId}' exists but has empty content`);
      console.log(`[PROMPT SERVICE] Using default system prompt due to empty content`);
      return addLanguageInstruction(DEFAULT_SUMMARIZATION_PROMPT, language);
    }
    
    console.log(`[PROMPT SERVICE] Successfully retrieved system prompt:`, {
      promptId,
      promptLength: promptData.content.length,
      promptFirstFewWords: promptData.content.substring(0, 200) + "...",
      wholePrompt: promptData.content // Log the entire prompt for debugging
    });
    
    // Add language instruction to the prompt
    return addLanguageInstruction(promptData.content, language);
  } catch (error) {
    console.error(`[PROMPT SERVICE] Unexpected error fetching system prompt:`, error);
    console.log(`[PROMPT SERVICE] Using default system prompt due to unexpected error`);
    return addLanguageInstruction(DEFAULT_SUMMARIZATION_PROMPT, language);
  }
}

/**
 * Adds language-specific instruction to the prompt
 * @param prompt The original system prompt
 * @param language The language code (e.g., 'en', 'he', 'ar')
 * @returns The prompt with added language instruction
 */
function addLanguageInstruction(prompt: string, language: string): string {
  // If the language is the default (English), no need to add instruction
  if (!language || language === 'en') {
    return prompt;
  }
  
  let languageInstruction = "";
  
  // Add specific language instructions based on language code
  switch (language) {
    case 'he':
      languageInstruction = "השיחה היא בעברית. סכם בעברית בלבד.\n\n";
      break;
    case 'ar':
      languageInstruction = "المحادثة باللغة العربية. يرجى تلخيصها باللغة العربية فقط.\n\n";
      break;
    default:
      // For other languages, use a generic instruction in English
      const languageName = getLanguageName(language);
      languageInstruction = `The conversation is in ${languageName}. Please summarize in ${languageName} only.\n\n`;
  }
  
  console.log(`[PROMPT SERVICE] Adding language instruction for ${language}: "${languageInstruction.trim()}"`);
  
  return languageInstruction + prompt;
}

/**
 * Get the language name from language code
 * @param languageCode The ISO language code
 * @returns The language name in English
 */
function getLanguageName(languageCode: string): string {
  const languageMap: Record<string, string> = {
    'en': 'English',
    'he': 'Hebrew',
    'ar': 'Arabic',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'it': 'Italian',
    'ja': 'Japanese',
    'ko': 'Korean',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'zh': 'Chinese'
  };
  
  return languageMap[languageCode] || languageCode;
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
