
import { supabaseClient } from "../services/supabaseClient.ts";

// Default system prompt to use if database fetch fails
const DEFAULT_SUMMARIZATION_PROMPT = 
  "You are an AI assistant that summarizes transcribed text into key points. Format the summary as structured notes with key concepts, decisions, action items, and important discussion points.";

/**
 * Returns a system prompt for the specified purpose
 * @param promptType The type of prompt to retrieve
 * @returns The system prompt string
 */
export async function getSystemPrompt(promptType: string): Promise<string> {
  try {
    console.log(`[PROMPT SERVICE] Attempting to fetch system prompt '${promptType}' from database`);
    
    const { data: promptData, error: promptError } = await supabaseClient
      .from('system_prompts')
      .select('content, id')
      .eq('id', promptType)
      .maybeSingle();
    
    if (promptError) {
      console.error(`[PROMPT SERVICE] Error fetching system prompt:`, promptError.message);
      console.log(`[PROMPT SERVICE] Using default system prompt due to database error`);
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    if (!promptData) {
      console.warn(`[PROMPT SERVICE] No prompt found with ID '${promptType}'`);
      console.log(`[PROMPT SERVICE] Using default system prompt due to missing prompt record`);
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    if (!promptData.content || promptData.content.trim() === '') {
      console.warn(`[PROMPT SERVICE] System prompt '${promptType}' exists but has empty content`);
      console.log(`[PROMPT SERVICE] Using default system prompt due to empty content`);
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    console.log(`[PROMPT SERVICE] Successfully retrieved system prompt:`, {
      promptType,
      promptId: promptData.id,
      promptLength: promptData.content.length,
      promptFirstFewWords: promptData.content.substring(0, 100) + "...",
      wholePrompt: promptData.content // Log entire prompt for debugging
    });
    
    return promptData.content;
  } catch (error) {
    console.error(`[PROMPT SERVICE] Unexpected error fetching system prompt:`, error);
    console.log(`[PROMPT SERVICE] Using default system prompt due to unexpected error`);
    return DEFAULT_SUMMARIZATION_PROMPT;
  }
}
