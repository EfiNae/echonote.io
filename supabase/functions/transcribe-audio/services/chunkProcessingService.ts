
// Handles chunking and processing large transcriptions
import { callOpenAIChatAPI } from './openaiService.ts';
import { getChunkProcessingPrompt, getFinalCombinationPrompt, fetchSystemPrompt, getDefaultSystemPrompt } from './promptService.ts';

const MAX_CHUNK_LENGTH = 14000;

export async function getSingleSummary(
  transcription: string,
  detectedLanguage?: string
): Promise<string> {
  console.log(`Processing single summary, fetching system prompt... Detected language: ${detectedLanguage || 'unknown'}`);
  
  // Fetch system prompt here for single summaries
  let systemPrompt;
  try {
    systemPrompt = await fetchSystemPrompt();
    console.log(`Successfully fetched system prompt of length: ${systemPrompt.length}`);
    
    // If Hebrew was detected, add language-specific instructions
    if (detectedLanguage === 'hebrew') {
      systemPrompt += `\n\nImportant: This transcription is in Hebrew. Please write your summary in Hebrew and maintain right-to-left (RTL) formatting.`;
      console.log('Added Hebrew-specific instructions to system prompt');
    }
    // Add language-specific instructions for other languages as needed
    else if (detectedLanguage && detectedLanguage !== 'english') {
      systemPrompt += `\n\nImportant: This transcription is in ${detectedLanguage}. Please write your summary in the same language.`;
      console.log(`Added ${detectedLanguage}-specific instructions to system prompt`);
    }
  } catch (error) {
    console.error('Error fetching system prompt for single summary:', error);
    console.log('Using default system prompt as fallback');
    systemPrompt = getDefaultSystemPrompt();
  }
  
  console.log(`Transcription length: ${transcription.length} characters`);
  console.log(`Sending chat completion request to OpenAI for single summary with full system prompt`);
  
  return await callOpenAIChatAPI(systemPrompt, transcription);
}

export async function processSummaryInChunks(
  transcription: string,
  detectedLanguage?: string
): Promise<string> {
  console.log(`Starting chunk processing without system prompt, will apply it only in final step. Detected language: ${detectedLanguage || 'unknown'}`);
  
  // Process in chunks with overlap
  const chunks = divideTranscriptionIntoChunks(transcription);
  console.log(`Divided transcription into ${chunks.length} chunks`);
  
  const chunkSummaries = await Promise.all(
    chunks.map((chunk, i) => processChunk(chunk, i + 1, chunks.length))
  );

  // If we have multiple summaries, combine them
  if (chunkSummaries.length > 1) {
    console.log('Combining multiple chunk summaries into a final summary');
    const combinedSummary = chunkSummaries.join("\n\n--- Next Section ---\n\n");
    
    // Only fetch the system prompt for the final summary
    let systemPrompt;
    try {
      console.log('Fetching system prompt from database for final summary...');
      systemPrompt = await fetchSystemPrompt();
      console.log('System prompt successfully fetched for final summary.');
      
      // If Hebrew was detected, add language-specific instructions
      if (detectedLanguage === 'hebrew') {
        systemPrompt += `\n\nImportant: This transcription is in Hebrew. Please write your summary in Hebrew and maintain right-to-left (RTL) formatting.`;
        console.log('Added Hebrew-specific instructions to system prompt for final combination');
      }
      // Add language-specific instructions for other languages as needed
      else if (detectedLanguage && detectedLanguage !== 'english') {
        systemPrompt += `\n\nImportant: This transcription is in ${detectedLanguage}. Please write your summary in the same language.`;
        console.log(`Added ${detectedLanguage}-specific instructions to system prompt for final combination`);
      }
    } catch (error) {
      console.error('Error fetching system prompt:', error.message);
      console.log('Using default system prompt as fallback for final summary');
      systemPrompt = getDefaultSystemPrompt();
    }
    
    return await getFinalSummary(combinedSummary, systemPrompt);
  }

  return chunkSummaries[0];
}

function divideTranscriptionIntoChunks(transcription: string): string[] {
  const chunks = [];
  let startIndex = 0;
  
  while (startIndex < transcription.length) {
    const endIndex = Math.min(startIndex + MAX_CHUNK_LENGTH, transcription.length);
    chunks.push(transcription.substring(startIndex, endIndex));
    startIndex += MAX_CHUNK_LENGTH - 500; // Overlap by 500 chars to maintain context
  }
  
  return chunks;
}

async function processChunk(
  chunk: string,
  chunkNumber: number,
  totalChunks: number
): Promise<string> {
  console.log(`Processing chunk ${chunkNumber}/${totalChunks} without system prompt`);
  
  const basicInstruction = getChunkProcessingPrompt(chunkNumber, totalChunks);
  console.log(`Sending chat completion request to OpenAI for chunk ${chunkNumber}`);

  return await callOpenAIChatAPI(basicInstruction, chunk);
}

async function getFinalSummary(
  combinedSummary: string,
  systemPrompt: string
): Promise<string> {
  console.log('Preparing final summary with system prompt...');
  console.log(`System prompt length: ${systemPrompt.length}, Combined summary length: ${combinedSummary.length}`);

  const finalPrompt = getFinalCombinationPrompt(systemPrompt);
  console.log(`Sending final combination request to OpenAI at ${new Date().toISOString()} with full system prompt`);

  return await callOpenAIChatAPI(finalPrompt, combinedSummary, 'gpt-4o-mini', 0.4);
}
