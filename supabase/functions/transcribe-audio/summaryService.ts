
// Main module that coordinates the summary generation process
import { processSummaryInChunks, getSingleSummary } from './services/chunkProcessingService.ts';

export async function generateSummary(
  transcription: string,
  maxChunkLength = 14000,
  detectedLanguage?: string
): Promise<string> {
  if (!Deno.env.get('OPENAI_API_KEY')) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    console.log(`Starting summary generation process with transcription length: ${transcription.length}, detected language: ${detectedLanguage || 'unknown'}`);
    
    if (transcription.length > maxChunkLength) {
      console.log(`Transcription exceeds max length (${transcription.length} > ${maxChunkLength}), processing in chunks...`);
      return await processSummaryInChunks(transcription, detectedLanguage);
    }

    console.log(`Processing complete transcription (${transcription.length} chars) in a single request...`);
    return await getSingleSummary(transcription, detectedLanguage);
  } catch (error) {
    console.error('Error in generateSummary:', error);
    console.log('Falling back to default system prompt due to error');
    
    // Fallback to default system prompt for any errors
    if (transcription.length > maxChunkLength) {
      return await processSummaryInChunks(transcription);
    }
    
    return await getSingleSummary(transcription);
  }
}
