
import { chunkTranscription, isCompleteSummary } from "../utils/transcriptionUtils.ts";
import { callOpenAIChatCompletion } from "./openaiClient.ts";
import { getSystemPrompt, getFormattingInstructions, getLanguageInstructions } from "./promptService.ts";

// Process a single chunk of transcription
export async function processSingleChunk(
  chunk: string,
  language: string,
  chunkIndex: number = 0,
  totalChunks: number = 1
): Promise<string> {
  console.log(`Processing chunk ${chunkIndex+1}/${totalChunks} (${chunk.length} chars)`);
  
  try {
    // Log the process of fetching and constructing prompts
    console.log(`[TRACE] Starting prompt construction for chunk ${chunkIndex+1}`);
    
    const systemPrompt = await getSystemPrompt('summarization');
    console.log(`[TRACE] Retrieved system prompt for summarization (${systemPrompt.length} chars)`);
    console.log(`[TRACE] System prompt first 100 chars: ${systemPrompt.substring(0, 100)}...`);
    
    const formattingInstructions = getFormattingInstructions();
    console.log(`[TRACE] Retrieved formatting instructions (${formattingInstructions.length} chars)`);
    
    const { languageInstruction, directionInstruction } = getLanguageInstructions(language);
    console.log(`[TRACE] Retrieved language instructions: Language=${language}, isRTL=${directionInstruction ? 'yes' : 'no'}`);
    
    // Create the full system message by combining all components
    const fullSystemPrompt = `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nThis is part ${chunkIndex+1} of ${totalChunks} of the transcription.`;
    
    // Log the combined system prompt
    console.log(`[TRACE] COMBINED_SYSTEM_PROMPT_LENGTH: ${fullSystemPrompt.length} characters`);
    console.log(`[TRACE] COMBINED_SYSTEM_PROMPT_FULL: ${fullSystemPrompt}`);
    
    const messages = [
      {
        role: "system",
        content: fullSystemPrompt
      },
      {
        role: "user",
        content: `Please provide a comprehensive summary of the following transcription (part ${chunkIndex+1} of ${totalChunks}), highlighting the key points, main ideas, and important details. IMPORTANT: Your entire response MUST be in ${language} language only. DO NOT translate to English.\n\nOrganize the summary with clear section headers and bullet points under each section. Use the • symbol for each bullet point. Format consistently like a professional document.\n\nTranscription Part ${chunkIndex+1}:\n${chunk}`
      }
    ];
    
    console.log(`[TRACE] Created full messages array with system prompt and user content`);
    console.log(`[TRACE] User message length: ${messages[1].content.length} characters`);
    
    // Call OpenAI with the prepared messages
    console.log(`[TRACE] Calling OpenAI API for chunk ${chunkIndex+1}/${totalChunks}`);
    const result = await callOpenAIChatCompletion("gpt-4o", messages, 0.3, 5000);
    console.log(`[TRACE] Received response from OpenAI for chunk ${chunkIndex+1}`);
    
    return result;
  } catch (error) {
    console.error(`Error processing chunk ${chunkIndex+1}:`, error);
    return `Error summarizing this section: ${error.message}`;
  }
}

// Combine multiple chunk summaries into one cohesive summary
export async function combineChunkSummaries(
  chunkSummaries: string[],
  language: string
): Promise<string> {
  console.log("Combining chunk summaries into a cohesive final summary");
  
  try {
    console.log(`[TRACE] Starting prompt construction for combined summary`);
    
    const systemPrompt = await getSystemPrompt('summarization');
    console.log(`[TRACE] Retrieved system prompt for summary combination (${systemPrompt.length} chars)`);
    console.log(`[TRACE] System prompt first 100 chars: ${systemPrompt.substring(0, 100)}...`);
    
    const formattingInstructions = getFormattingInstructions();
    console.log(`[TRACE] Retrieved formatting instructions (${formattingInstructions.length} chars)`);
    
    const { languageInstruction, directionInstruction } = getLanguageInstructions(language);
    console.log(`[TRACE] Retrieved language instructions: Language=${language}, isRTL=${directionInstruction ? 'yes' : 'no'}`);
    
    // Create the full system message for combination
    const fullSystemPrompt = `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nYou are consolidating multiple summaries into one comprehensive summary.`;
    
    // Log the combined system prompt
    console.log(`[TRACE] COMBINED_SYSTEM_PROMPT_LENGTH: ${fullSystemPrompt.length} characters`);
    console.log(`[TRACE] COMBINED_SYSTEM_PROMPT_FULL: ${fullSystemPrompt}`);
    
    const messages = [
      {
        role: "system",
        content: fullSystemPrompt
      },
      {
        role: "user",
        content: `Please integrate these separate summaries into one cohesive, well-structured comprehensive summary. Eliminate redundancies, organize related information together, and ensure the final summary covers all important points from the original transcription. IMPORTANT: Your entire response MUST be in ${language} language only.\n\nHere are the summaries to integrate:\n\n${chunkSummaries.join('\n\n==========\n\n')}`
      }
    ];
    
    console.log(`[TRACE] Created full messages array for summary combination`);
    console.log(`[TRACE] User message contains ${chunkSummaries.length} chunk summaries to combine`);
    
    // Call OpenAI with the prepared messages
    console.log(`[TRACE] Calling OpenAI API for summary combination`);
    const result = await callOpenAIChatCompletion("gpt-4o", messages, 0.3, 5000);
    console.log(`[TRACE] Received combined summary response from OpenAI`);
    
    return result;
  } catch (error) {
    console.error("Error combining summaries:", error);
    return chunkSummaries.join('\n\n==========\n\n');
  }
}

// Retry summarization with a more focused prompt if the initial summary is incomplete
export async function retrySummarization(
  transcription: string,
  language: string
): Promise<string> {
  console.log("Summary appears incomplete, retrying with more focused prompt...");
  
  try {
    console.log(`[TRACE] Starting prompt construction for retry summarization`);
    
    const systemPrompt = await getSystemPrompt('summarization');
    console.log(`[TRACE] Retrieved system prompt for retry (${systemPrompt.length} chars)`);
    console.log(`[TRACE] System prompt first 100 chars: ${systemPrompt.substring(0, 100)}...`);
    
    const formattingInstructions = getFormattingInstructions();
    console.log(`[TRACE] Retrieved formatting instructions (${formattingInstructions.length} chars)`);
    
    const { languageInstruction, directionInstruction } = getLanguageInstructions(language);
    console.log(`[TRACE] Retrieved language instructions: Language=${language}, isRTL=${directionInstruction ? 'yes' : 'no'}`);
    
    // Create the full system message for retry
    const fullSystemPrompt = `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nYou are creating a COMPLETE summary with CLEAR SECTIONS and BULLET POINTS. Ensure your summary is COMPLETE and NOT TRUNCATED.`;
    
    // Log the combined system prompt
    console.log(`[TRACE] RETRY_SYSTEM_PROMPT_LENGTH: ${fullSystemPrompt.length} characters`);
    console.log(`[TRACE] RETRY_SYSTEM_PROMPT_FULL: ${fullSystemPrompt}`);
    
    const messages = [
      {
        role: "system",
        content: fullSystemPrompt
      },
      {
        role: "user",
        content: `The previous summary attempt was incomplete. Create a more concise but COMPLETE summary of the following content. Focus on the key points only, but make sure to cover ALL main topics and end each section properly. IMPORTANT: Your entire response MUST be in ${language} language only.\n\nContent to summarize:\n${transcription.substring(0, 15000)}`
      }
    ];
    
    console.log(`[TRACE] Created full messages array for retry summarization`);
    console.log(`[TRACE] Using first 15000 chars of transcription for retry`);
    
    // Call OpenAI with the prepared messages
    console.log(`[TRACE] Calling OpenAI API for retry summarization`);
    const result = await callOpenAIChatCompletion("gpt-4o", messages, 0.2, 5000);
    console.log(`[TRACE] Received retry summary response from OpenAI`);
    
    return result;
  } catch (error) {
    console.error("Error in retry summarization:", error);
    return `Failed to generate complete summary: ${error.message}. Please try again or check the original transcription.`;
  }
}
