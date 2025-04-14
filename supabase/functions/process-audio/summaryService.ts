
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
    // Get the appropriate system prompt from the database
    console.log("Fetching summarization prompt from database");
    const prompt = await getSystemPrompt("summarization");
    console.log(`Retrieved system prompt for summarization (length: ${prompt.length})`);
    
    // Generate the summary using OpenAI
    console.log("Sending text to OpenAI for summarization");
    const { summary, title } = await generateSummary(transcription, prompt, language);
    console.log(`Generated summary (${summary.length} chars) and title: "${title}"`);
    
    return {
      summary,
      title
    };
  } catch (error) {
    console.error("Error creating summary:", error);
    throw new Error(`Summary generation failed: ${error.message}`);
  }
}
