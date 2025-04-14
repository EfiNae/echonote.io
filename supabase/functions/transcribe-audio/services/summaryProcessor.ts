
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
  console.log(`[SUMMARY PROCESSOR] Processing chunk ${chunkIndex+1}/${totalChunks} (${chunk.length} chars)`);
  
  // Fetch the prompt from the database
  const systemPrompt = await getSystemPrompt('summarization');
  console.log(`[SUMMARY PROCESSOR] Retrieved system prompt:`, {
    id: 'summarization',
    fullPromptFirstParagraph: systemPrompt.split('\n\n')[0],
    firstFewWords: systemPrompt.substring(0, 300) + "...",
    promptLength: systemPrompt.length
  });
  
  // We're no longer adding additional formatting instructions or language instructions here
  // Just using the pure database prompt
  
  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: `Please provide a comprehensive summary of the following transcription (part ${chunkIndex+1} of ${totalChunks}). This is ${language} language content.\n\nTranscription Part ${chunkIndex+1}:\n${chunk}`
    }
  ];
  
  return await callOpenAIChatCompletion("gpt-4o", messages, 0.3, 5000);
}

// Combine multiple chunk summaries into one cohesive summary
export async function combineChunkSummaries(
  chunkSummaries: string[],
  language: string
): Promise<string> {
  console.log("Combining chunk summaries into a cohesive final summary");
  
  // Fetch the prompt from the database
  const systemPrompt = await getSystemPrompt('summarization');
  console.log(`Retrieved system prompt for combining summaries (length: ${systemPrompt.length})`);
  
  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: `Please integrate these separate summaries into one cohesive, well-structured comprehensive summary for ${language} language content. Eliminate redundancies and organize related information together.\n\nHere are the summaries to integrate:\n\n${chunkSummaries.join('\n\n==========\n\n')}`
    }
  ];
  
  return await callOpenAIChatCompletion("gpt-4o", messages, 0.3, 5000);
}

// Retry summarization with a more focused prompt if the initial summary is incomplete
export async function retrySummarization(
  transcription: string,
  language: string
): Promise<string> {
  console.log("Summary appears incomplete, retrying with more focused prompt...");
  
  // Fetch the prompt from the database
  const systemPrompt = await getSystemPrompt('summarization');
  console.log(`Retrieved system prompt for retry summarization (length: ${systemPrompt.length})`);
  
  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: `The previous summary attempt was incomplete. Create a more concise but COMPLETE summary of the following ${language} language content. Focus on the key points only, but make sure to cover ALL main topics.\n\nContent to summarize:\n${transcription.substring(0, 15000)}`
    }
  ];
  
  return await callOpenAIChatCompletion("gpt-4o", messages, 0.2, 5000);
}
