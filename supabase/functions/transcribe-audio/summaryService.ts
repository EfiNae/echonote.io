
import { chunkTranscription, isCompleteSummary } from "./utils/transcriptionUtils.ts";
import { processSingleChunk, combineChunkSummaries, retrySummarization } from "./services/summaryProcessor.ts";
import { generateTitleFromSummary } from "./services/titleGenerator.ts";

export async function createSummary(
  transcription: string,
  language: string = "en"
): Promise<string> {
  if (!transcription) {
    throw new Error("No transcription provided for summary generation");
  }

  try {
    console.log("Creating summary with OpenAI");
    console.log("Using language:", language);
    console.log("Transcription length:", transcription.length, "characters");
    
    // Always use chunking for more reliable processing
    const transcriptionChunks = chunkTranscription(transcription, 8000);
    console.log(`Split transcription into ${transcriptionChunks.length} chunks for processing`);
    
    let fullSummary = '';
    let retryCount = 0;
    const MAX_RETRIES = 2;
    
    // Process each chunk or the full transcription
    if (transcriptionChunks.length > 1) {
      // Process in chunks and concatenate results
      const chunkSummaries = [];
      
      for (let i = 0; i < transcriptionChunks.length; i++) {
        try {
          const chunkSummary = await processSingleChunk(
            transcriptionChunks[i], 
            language, 
            i, 
            transcriptionChunks.length
          );
          console.log(`Chunk ${i+1} summary length: ${chunkSummary.length} chars`);
          chunkSummaries.push(chunkSummary);
        } catch (error) {
          console.error(`Error processing chunk ${i+1}:`, error);
          // Continue with other chunks even if one fails
          chunkSummaries.push(`[Error processing chunk ${i+1}: ${error.message}]`);
        }
      }
      
      // If we processed multiple chunks, we need to combine them
      if (chunkSummaries.length > 1) {
        try {
          fullSummary = await combineChunkSummaries(chunkSummaries, language);
          
          // Check if summary appears complete
          if (!isCompleteSummary(fullSummary) && retryCount < MAX_RETRIES) {
            retryCount++;
            const retrySummary = await retrySummarization(transcription, language);
            fullSummary = retrySummary;
            console.log("Retry generated a new summary with length:", fullSummary.length);
          }
        } catch (error) {
          console.error("Error combining summaries:", error);
          // If combination fails, just concatenate the chunk summaries
          fullSummary = chunkSummaries.join('\n\n==========\n\n');
        }
      } else {
        fullSummary = chunkSummaries[0];
      }
    } else {
      // Process the entire transcription in one go (for shorter transcriptions)
      try {
        fullSummary = await processSingleChunk(transcription, language);
        
        // Check if summary appears complete
        if (!isCompleteSummary(fullSummary) && retryCount < MAX_RETRIES) {
          retryCount++;
          const retrySummary = await retrySummarization(transcription, language);
          fullSummary = retrySummary;
          console.log("Retry generated a new summary with length:", fullSummary.length);
        }
      } catch (error) {
        console.error("Error generating single summary:", error);
        throw error; // Rethrow to be handled by the caller
      }
    }
    
    console.log("Summary generated successfully");
    console.log(`Summary language: ${language}`);
    console.log(`Summary length: ${fullSummary.length} characters`);
    console.log(`Is summary complete: ${isCompleteSummary(fullSummary)}`);
    
    return fullSummary;
  } catch (error) {
    console.error("Error in summaryService:", error);
    throw new Error(`Error generating summary: ${error.message}`);
  }
}

export async function createSummaryWithTitle(
  transcription: string,
  language: string = "en"
): Promise<{ summary: string; title: string }> {
  // First generate the summary
  const summary = await createSummary(transcription, language);
  
  try {
    // Then generate a title based on the summary
    console.log("Generating title for the summary");
    const title = await generateTitleFromSummary(summary, language);
    console.log(`Title generated: "${title}"`);
    
    return { summary, title };
  } catch (error) {
    console.error("Error generating title:", error);
    // Return the summary even if title generation fails
    return { 
      summary, 
      title: `Meeting Note ${new Date().toLocaleString()}` // Fallback title
    };
  }
}
