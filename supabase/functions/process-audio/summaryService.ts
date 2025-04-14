
import { getSystemPrompt } from "./services/promptService.ts";
import { generateSummary } from "./services/openaiClient.ts";

/**
 * Creates a summary with title for transcribed text
 * @param transcription The transcribed text to summarize
 * @param language The detected language of the transcription
 * @returns Object containing summary and title
 */
export async function createSummaryWithTitle(transcription: string, language: string = "en"): Promise<{ summary: string; title: string }> {
  try {
    // Get the appropriate system prompt from the database with language instruction
    console.log(`[SUMMARY SERVICE] Fetching summarization prompt from database for language: ${language}`);
    const prompt = await getSystemPrompt("summarization", language);
    console.log(`[SUMMARY SERVICE] Retrieved system prompt for summarization (length: ${prompt.length})`);
    
    // Generate the summary using OpenAI with language-specific prompt
    console.log(`[SUMMARY SERVICE] Sending text to OpenAI for summarization in ${language} language`);
    const { summary, title } = await generateSummary(transcription, prompt, language);
    console.log(`[SUMMARY SERVICE] Generated summary (${summary.length} chars) and title: "${title}"`);
    
    return {
      summary,
      title
    };
  } catch (error) {
    console.error("[SUMMARY SERVICE] Error creating summary:", error);
    throw new Error(`Summary generation failed: ${error.message}`);
  }
}
