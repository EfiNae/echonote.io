
import { adminClient } from './supabaseClient.ts'

// Default system prompt to use if database fetch fails
const DEFAULT_META_SUMMARY_PROMPT = 
  "You are a Meta-Summary generator. You receive up to 3 individual summaries and must produce a concise, combined overview that captures the key points and relationships between them.";

export async function getSystemPrompt(promptId: string = 'meta-summary'): Promise<string> {
  try {
    console.log("Fetching system prompt from database")
    const { data: promptData, error: promptError } = await adminClient
      .from('system_prompts')
      .select('content')
      .eq('id', promptId)
      .single();
    
    if (promptError) {
      console.warn("Error fetching system prompt:", promptError.message);
      console.log("Using default meta-summary prompt");
      return DEFAULT_META_SUMMARY_PROMPT;
    }
    
    console.log("Using system prompt:", {
      promptLength: promptData.content.length,
      promptFirstFewWords: promptData.content.substring(0, 50) + "..."
    });
    
    return promptData.content;
  } catch (error) {
    console.error("Error fetching system prompt:", error);
    return DEFAULT_META_SUMMARY_PROMPT;
  }
}
