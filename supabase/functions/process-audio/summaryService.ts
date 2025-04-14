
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
    // Get the appropriate system prompt
    let prompt;
    try {
      prompt = await getSystemPrompt("summary");
      console.log(`Retrieved system prompt for summary (${prompt.length} chars)`);
    } catch (promptError) {
      console.error("Error getting system prompt:", promptError);
      // Use a default prompt if the custom one can't be fetched
      prompt = `You are a professional transcriptionist. Create a comprehensive summary with bullet points of the following transcription, highlighting key points, action items, and important discussions. Also create a title for this transcription.`;
      console.log("Using default summary prompt due to error");
    }
    
    // Generate the summary using OpenAI with retry logic
    let attemptCount = 0;
    const maxAttempts = 3;
    let lastError = null;
    
    while (attemptCount < maxAttempts) {
      try {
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
    
    // If all attempts failed, return a basic summary and title
    console.error("Creating fallback summary due to persistent errors");
    const fallbackTitle = `Transcription from ${new Date().toLocaleDateString()}`;
    const fallbackSummary = `**Automatic summary could not be generated.**\n\nTranscription preview:\n\n${transcription.substring(0, 500)}...\n\n[Full transcription available below]`;
    
    return {
      summary: fallbackSummary,
      title: fallbackTitle
    };
  } catch (error) {
    console.error("Critical error creating summary:", error);
    throw new Error(`Summary generation failed: ${error.message}`);
  }
}
