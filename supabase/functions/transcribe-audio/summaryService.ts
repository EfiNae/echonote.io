
import { callOpenAIChatCompletion } from "./services/openaiClient.ts";
import { getSystemPrompt, getFormattingInstructions, getLanguageInstructions } from "./services/promptService.ts";
import { chunkTranscription, isCompleteSummary } from "./utils/transcriptionUtils.ts";
import { processSingleChunk, combineChunkSummaries, retrySummarization } from "./services/summaryProcessor.ts";

export async function createSummaryWithTitle(transcription: string, language: string = 'en'): Promise<{ summary: string, title: string }> {
  console.log(`Creating summary with title for ${transcription.length} chars of text in ${language} language`);
  
  // Generate title separately from summary
  const title = await generateTitle(transcription, language);
  console.log(`Generated title: "${title}"`);
  
  // For very long transcriptions, chunk them and process separately
  let summary: string;
  if (transcription.length > 10000) {
    const chunks = chunkTranscription(transcription, 10000);
    console.log(`Processing ${chunks.length} chunks of transcription`);
    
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
    console.log("Summary appears incomplete, retrying...");
    summary = await retrySummarization(transcription, language);
  }
  
  return { summary, title };
}

async function generateTitle(transcription: string, language: string): Promise<string> {
  console.log("Generating title from transcription");

  // Use a smaller portion of the transcription for title generation
  const titleContent = transcription.length > 3000 
    ? transcription.substring(0, 1500) + "..." + transcription.substring(transcription.length - 1500) 
    : transcription;
  
  try {
    // Fetch the title generation prompt directly
    const systemPrompt = await getSystemPrompt('title_generation');
    console.log(`Using title generation prompt (${systemPrompt.length} chars)`);
    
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
  } catch (error) {
    console.error("Error generating title:", error);
    return `Transcription ${new Date().toLocaleDateString()}`;
  }
}
