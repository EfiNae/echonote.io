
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
    console.log(`Fetching system prompt '${promptType}' from database`);
    
    const { data: promptData, error: promptError } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', promptType)
      .single();
    
    if (promptError) {
      console.error("Error fetching system prompt:", promptError.message);
      console.log("Using default system prompt due to database error");
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    if (!promptData || !promptData.content || promptData.content.trim() === '') {
      console.warn(`System prompt '${promptType}' exists but has empty content`);
      console.log("Using default system prompt due to empty content");
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    console.log("Successfully retrieved system prompt:", {
      promptType,
      promptLength: promptData.content.length,
      promptFirstFewWords: promptData.content.substring(0, 50) + "..."
    });
    
    return promptData.content;
  } catch (error) {
    console.error("Unexpected error fetching system prompt:", error);
    console.log("Using default system prompt due to unexpected error");
    return DEFAULT_SUMMARIZATION_PROMPT;
  }
}
