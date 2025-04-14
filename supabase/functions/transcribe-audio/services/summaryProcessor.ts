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
  
  // Rest of the existing function remains the same
  const formattingInstructions = getFormattingInstructions();
  const { languageInstruction, directionInstruction } = getLanguageInstructions(language);
  
  const messages = [
    {
      role: "system",
      content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nThis is part ${chunkIndex+1} of ${totalChunks} of the transcription.`
    },
    {
      role: "user",
      content: `Please provide a comprehensive summary of the following transcription (part ${chunkIndex+1} of ${totalChunks}), highlighting the key points, main ideas, and important details. IMPORTANT: Your entire response MUST be in ${language} language only. DO NOT translate to English.\n\nOrganize the summary with clear section headers and bullet points under each section. Use the • symbol for each bullet point. Format consistently like a professional document.\n\nTranscription Part ${chunkIndex+1}:\n${chunk}`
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
  const systemPrompt = await getSystemPrompt();
  console.log(`Retrieved system prompt for combining summaries (length: ${systemPrompt.length})`);
  
  const formattingInstructions = getFormattingInstructions();
  const { languageInstruction, directionInstruction } = getLanguageInstructions(language);
  
  const messages = [
    {
      role: "system",
      content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nYou are consolidating multiple summaries into one comprehensive summary.`
    },
    {
      role: "user",
      content: `Please integrate these separate summaries into one cohesive, well-structured comprehensive summary. Eliminate redundancies, organize related information together, and ensure the final summary covers all important points from the original transcription. IMPORTANT: Your entire response MUST be in ${language} language only.\n\nHere are the summaries to integrate:\n\n${chunkSummaries.join('\n\n==========\n\n')}`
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
  const systemPrompt = await getSystemPrompt();
  console.log(`Retrieved system prompt for retry summarization (length: ${systemPrompt.length})`);
  
  const formattingInstructions = getFormattingInstructions();
  const { languageInstruction, directionInstruction } = getLanguageInstructions(language);
  
  const messages = [
    {
      role: "system",
      content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nYou are creating a COMPLETE summary with CLEAR SECTIONS and BULLET POINTS. Ensure your summary is COMPLETE and NOT TRUNCATED.`
    },
    {
      role: "user",
      content: `The previous summary attempt was incomplete. Create a more concise but COMPLETE summary of the following content. Focus on the key points only, but make sure to cover ALL main topics and end each section properly. IMPORTANT: Your entire response MUST be in ${language} language only.\n\nContent to summarize:\n${transcription.substring(0, 15000)}`
    }
  ];
  
  return await callOpenAIChatCompletion("gpt-4o", messages, 0.2, 5000);
}
