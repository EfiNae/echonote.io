
import { callOpenAIChatCompletion } from "./services/openaiClient.ts";
import { getSystemPrompt, getFormattingInstructions, getLanguageInstructions } from "./services/promptService.ts";
import { chunkTranscription, isCompleteSummary } from "./utils/transcriptionUtils.ts";
import { processSingleChunk, combineChunkSummaries, retrySummarization } from "./services/summaryProcessor.ts";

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
  console.log("[SUMMARY SERVICE] Generating title from transcription");

  // Use a smaller portion of the transcription for title generation
  const titleContent = transcription.length > 3000 
    ? transcription.substring(0, 1500) + "..." + transcription.substring(transcription.length - 1500) 
    : transcription;
  
  // Get the system prompt from the database for title generation
  const systemPrompt = await getSystemPrompt('title_generation');
  console.log(`[SUMMARY SERVICE] Retrieved system prompt for title generation (length: ${systemPrompt.length})`);
  console.log(`[SUMMARY SERVICE] Title prompt preview: ${systemPrompt.substring(0, 100)}...`);
  
  const { languageInstruction } = getLanguageInstructions(language);
  
  const messages = [
    {
      role: "system",
      content: `${systemPrompt}`
    },
    {
      role: "user",
      content: `Generate a concise, informative title (5-8 words) for this transcription. The title should capture the main topic and purpose. ${languageInstruction}\n\nTranscription:\n${titleContent}`
    }
  ];
  
  // Use the GPT-4 model for title generation
  const titleText = await callOpenAIChatCompletion("gpt-4o-mini", messages);
  
  // Clean up the title (remove quotes if present)
  let cleanTitle = titleText.replace(/^["']|["']$/g, '').trim();
  
  // Limit title length
  if (cleanTitle.length > 100) {
    cleanTitle = cleanTitle.substring(0, 97) + '...';
  }
  
  return cleanTitle;
}
