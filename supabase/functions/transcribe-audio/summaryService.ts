
// Main module that coordinates the summary generation process
import { callOpenAIChatAPI } from './services/openaiService.ts';
import { fetchSystemPrompt, getDefaultSystemPrompt } from './services/promptService.ts';
import { processSummaryInChunks } from './services/chunkProcessingService.ts';

export async function generateSummary(
  transcription: string,
  maxChunkLength = 14000
): Promise<string> {
  if (!Deno.env.get('OPENAI_API_KEY')) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    console.log('Starting summary generation process with transcription length:', transcription.length);
    
    if (transcription.length > maxChunkLength) {
      console.log(`Transcription exceeds max length (${transcription.length} > ${maxChunkLength}), processing in chunks...`);
      return await processSummaryInChunks(transcription);
    }

    console.log(`Processing complete transcription (${transcription.length} chars) in a single request...`);
    return await getSingleSummary(transcription);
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

async function getSingleSummary(
  transcription: string
): Promise<string> {
  console.log('Processing single summary, fetching system prompt...');
  
  // Fetch system prompt here for single summaries
  let systemPrompt;
  try {
    systemPrompt = await fetchSystemPrompt();
    console.log(`Successfully fetched system prompt of length: ${systemPrompt.length}`);
  } catch (error) {
    console.error('Error fetching system prompt for single summary:', error);
    console.log('Using default system prompt as fallback');
    systemPrompt = getDefaultSystemPrompt();
  }
  
  console.log(`Transcription length: ${transcription.length} characters`);
  console.log(`Sending chat completion request to OpenAI for single summary with full system prompt`);
  
  return await callOpenAIChatAPI(systemPrompt, transcription);
}
