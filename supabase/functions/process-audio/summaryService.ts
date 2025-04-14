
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
    // Get the appropriate system prompt - directly fetch the prompt we need
    let prompt;
    try {
      prompt = await getSystemPrompt("summary");
      console.log(`Retrieved system prompt for summary (${prompt.length} chars)`);
      console.log(`PROMPT_PREVIEW: ${prompt.substring(0, 100)}...`);
    } catch (promptError) {
      console.error("Error getting system prompt:", promptError);
      throw new Error(`Failed to get summary prompt: ${promptError.message}`);
    }
    
    // Generate the summary using OpenAI with retry logic
    let attemptCount = 0;
    const maxAttempts = 3;
    let lastError = null;
    
    while (attemptCount < maxAttempts) {
      try {
        console.log(`Generating summary, attempt ${attemptCount + 1}/${maxAttempts}`);
        const { summary, title } = await generateSummary(transcription, prompt, language);
        return { summary, title };
      } catch (summaryError) {
        lastError = summaryError;
        attemptCount++;
        
        console.error(`Summary generation attempt ${attemptCount} failed:`, summaryError);
        
        if (attemptCount >= maxAttempts) {
          console.error(`All ${maxAttempts} summary generation attempts failed`);
          break;
        }
        
        // Wait before retrying with exponential backoff
        const delay = Math.pow(2, attemptCount) * 1000;
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    // If all attempts failed, provide detailed error
    console.error("Creating error response due to persistent errors");
    throw new Error(`Summary generation failed after ${maxAttempts} attempts: ${lastError?.message}`);
  } catch (error) {
    console.error("Critical error creating summary:", error);
    throw new Error(`Summary generation failed: ${error.message}`);
  }
}
