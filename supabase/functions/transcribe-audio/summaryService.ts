
import { getSystemPrompt } from "./services/promptService.ts";
import { chunkTranscription, isCompleteSummary } from "./utils/transcriptionUtils.ts";
import { processSingleChunk, combineChunkSummaries, retrySummarization } from "./services/summaryProcessor.ts";
import { callOpenAIChatCompletion } from "./services/openaiClient.ts";

export async function createSummaryWithTitle(transcription: string, language: string = 'en'): Promise<{ summary: string, title: string }> {
  console.log(`[SUMMARY SERVICE] Creating summary with title for ${transcription.length} chars of text in ${language} language`);
  
  // Generate title separately from summary
  const title = await generateTitle(transcription, language);
  console.log(`[SUMMARY SERVICE] Generated title: "${title}"`);
  
  // For very long transcriptions, chunk them and process separately
  let summary: string;
  if (transcription.length > 10000) {
    const chunks = chunkTranscription(transcription, 10000);
    console.log(`[SUMMARY SERVICE] Processing ${chunks.length} chunks of transcription`);
    
    // Process each chunk
    const chunkSummaries = await Promise.all(
      chunks.map((chunk, index) => 
        processSingleChunk(chunk, language, index, chunks.length)
      )
    );
    
    // Combine the summaries
    summary = await combineChunkSummaries(chunkSummaries, language);
  } else {
    // Process as a single chunk
    summary = await processSingleChunk(transcription, language);
  }
  
  // Check if summary seems incomplete
  if (!isCompleteSummary(summary)) {
    console.log("[SUMMARY SERVICE] Summary appears incomplete, retrying...");
    summary = await retrySummarization(transcription, language);
  }
  
  return { summary, title };
}

async function generateTitle(transcription: string, language: string): Promise<string> {
  console.log(`[SUMMARY SERVICE] Generating title from transcription in ${language} language`);

  // Use a smaller portion of the transcription for title generation
  const titleContent = transcription.length > 3000 
    ? transcription.substring(0, 1500) + "..." + transcription.substring(transcription.length - 1500) 
    : transcription;
  
  // Get the system prompt from the database for title generation with language instruction
  const systemPrompt = await getSystemPrompt('title_generation', language);
  console.log(`[SUMMARY SERVICE] Retrieved system prompt for title generation (length: ${systemPrompt.length})`);
  console.log(`[SUMMARY SERVICE] Title prompt preview: ${systemPrompt.substring(0, 100)}...`);
  
  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: `Generate a concise, informative title (5-8 words) for this transcription. The title should capture the main topic and purpose.\n\nTranscription:\n${titleContent}`
    }
  ];
  
  // Use the GPT-4o-mini model for title generation
  const titleText = await callOpenAIChatCompletion("gpt-4o-mini", messages);
  
  // Clean up the title (remove quotes, markdown, and "Title:" prefix)
  const cleanTitle = cleanTitleText(titleText);
  
  return cleanTitle;
}

/**
 * Cleans title text by removing markdown formatting, quotes, and prefixes
 * @param titleText The raw title text from the AI
 * @returns A clean, plain text title
 */
function cleanTitleText(titleText: string): string {
  // Remove any markdown formatting (**, ##, etc.)
  let cleanedTitle = titleText.replace(/(\*\*|\*|__|_|##|#)/g, '');
  
  // Remove any "Title:" prefix if present
  cleanedTitle = cleanedTitle.replace(/^Title:\s*/i, '');
  
  // Remove surrounding quotes if present
  cleanedTitle = cleanedTitle.replace(/^["']|["']$/g, '').trim();
  
  // Trim any extra whitespace
  cleanedTitle = cleanedTitle.trim();
  
  // If the title is empty after cleaning, provide a default
  if (!cleanedTitle) {
    cleanedTitle = `Meeting Note ${new Date().toLocaleString()}`;
  }
  
  // Limit title length
  if (cleanedTitle.length > 100) {
    cleanedTitle = cleanedTitle.substring(0, 97) + '...';
  }
  
  console.log(`[SUMMARY SERVICE] Cleaned title: "${cleanedTitle}" (original: "${titleText}")`);
  
  return cleanedTitle;
}
