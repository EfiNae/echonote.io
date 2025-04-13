
/**
 * Utility for processing audio data in chunks
 */
import { transcribeWithWhisper } from "../whisperService.ts";

// Maximum number of retries for failed chunks
const MAX_RETRIES = 3;

/**
 * Split base64 into manageable chunks for processing
 * @param base64Data Base64-encoded audio data
 * @param maxChunkSize Maximum size per chunk in bytes
 * @returns Array of base64 string chunks
 */
export function splitBase64IntoChunks(base64Data: string, maxChunkSize = 2 * 1024 * 1024): string[] {
  // Clean the base64 data if it has a data URL prefix
  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  
  // Base64 uses about 4 characters to represent 3 bytes
  // Using a smaller chunk size (2MB instead of 3MB) to further reduce memory pressure
  const charactersPerChunk = Math.floor(maxChunkSize * 4 / 3);
  
  // Add a small overlap between chunks to avoid cutting words
  const overlap = 200; // Increased overlap characters
  
  const chunks = [];
  let position = 0;
  
  while (position < cleanBase64.length) {
    const endPosition = Math.min(position + charactersPerChunk, cleanBase64.length);
    chunks.push(cleanBase64.slice(position, endPosition));
    
    // Move position forward, accounting for overlap
    position = endPosition - (position > 0 ? overlap : 0);
  }
  
  console.log(`Split base64 data (${cleanBase64.length} chars) into ${chunks.length} chunks of ~${charactersPerChunk} chars each`);
  return chunks;
}

/**
 * Process all audio chunks and combine the transcriptions
 * @param chunks Array of base64 audio chunks
 * @param fileType MIME type of the audio file
 * @returns Combined transcription and detected language
 */
export async function processAllChunks(chunks: string[], fileType: string): Promise<{ 
  fullTranscription: string; 
  language: string; 
  chunkStats: { total: number; successful: number; failed: number };
  failedChunks: { index: number; error: string; retries: number }[];
}> {
  let fullTranscription = '';
  let detectedLanguage = 'en';
  const chunkStats = { total: chunks.length, successful: 0, failed: 0 };
  const failedChunks: { index: number; error: string; retries: number }[] = [];
  
  // Process all chunks first pass
  console.log(`Starting initial processing of ${chunks.length} chunks...`);
  
  // Process chunks with more conservative parallelism (max 2 at a time) to avoid memory pressure
  const batchSize = 2;
  const results: {index: number; text?: string; language?: string; error?: string}[] = [];
  
  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize).map((chunk, batchIndex) => {
      const index = i + batchIndex;
      return processChunk(chunk, fileType, index);
    });
    
    const batchResults = await Promise.all(batch);
    results.push(...batchResults);
    
    // Add a small delay between batches to allow memory to be reclaimed
    if (i + batchSize < chunks.length) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  // Process results in order
  for (const result of results) {
    if (result.text) {
      fullTranscription += `\n\n[CHUNK ${result.index + 1}]\n${result.text}`;
      chunkStats.successful++;
      
      // Use the language detected in the first successful chunk
      if (detectedLanguage === 'en' && result.language) {
        detectedLanguage = result.language;
        console.log(`Setting primary language to: ${detectedLanguage}`);
      }
    } else {
      chunkStats.failed++;
      failedChunks.push({ 
        index: result.index, 
        error: result.error || "Unknown error", 
        retries: 0 
      });
    }
  }
  
  // Retry failed chunks with increased delay between retries
  if (failedChunks.length > 0) {
    console.log(`Retrying ${failedChunks.length} failed chunks...`);
    
    for (const failedChunk of failedChunks) {
      let retryCount = 0;
      let success = false;
      
      while (retryCount < MAX_RETRIES && !success) {
        retryCount++;
        failedChunk.retries = retryCount;
        console.log(`Retry ${retryCount}/${MAX_RETRIES} for chunk ${failedChunk.index + 1}`);
        
        try {
          // Use exponential backoff for retries
          const backoffTime = Math.pow(2, retryCount) * 500;
          await new Promise(resolve => setTimeout(resolve, backoffTime));
          
          const { text: chunkTranscription } = await transcribeWithWhisper(
            chunks[failedChunk.index], 
            fileType
          );
          
          fullTranscription += `\n\n[CHUNK ${failedChunk.index + 1} (RETRY)]\n${chunkTranscription}`;
          
          console.log(`Retry succeeded for chunk ${failedChunk.index + 1}, added ${chunkTranscription.length} chars`);
          
          chunkStats.successful++;
          chunkStats.failed--;
          success = true;
        } catch (error) {
          console.error(`Retry ${retryCount} failed for chunk ${failedChunk.index + 1}:`, error);
          failedChunk.error = error.message || "Unknown retry error";
        }
      }
    }
  }
  
  console.log(`Chunk processing completed: ${chunkStats.successful}/${chunkStats.total} chunks processed successfully`);
  console.log(`Total transcription length: ${fullTranscription.length} characters`);
  
  return {
    fullTranscription: fullTranscription.trim(),
    language: detectedLanguage,
    chunkStats,
    failedChunks
  };
}

// Helper function to process a single chunk
async function processChunk(chunk: string, fileType: string, index: number): Promise<{
  index: number;
  text?: string;
  language?: string;
  error?: string;
}> {
  console.log(`Processing chunk ${index + 1}`);
  try {
    const startTime = performance.now();
    
    const { text: chunkTranscription, language } = await transcribeWithWhisper(chunk, fileType);
    
    const processingTime = performance.now() - startTime;
    
    // Log chunk details
    console.log(`Chunk ${index + 1} transcription completed in ${processingTime.toFixed(0)}ms: ${chunkTranscription.length} chars`);
    console.log(`Chunk ${index + 1} language: ${language}`);
    
    // Save memory by not logging the entire text
    if (chunkTranscription.length > 100) {
      console.log(`Chunk ${index + 1} sample: "${chunkTranscription.substring(0, 50)}..."`);
    } else {
      console.log(`Chunk ${index + 1} sample: "${chunkTranscription}"`);
    }
    
    return {
      index,
      text: chunkTranscription,
      language
    };
  } catch (error) {
    console.error(`Error processing chunk ${index + 1}:`, error);
    return {
      index,
      error: error.message || "Unknown chunk processing error"
    };
  }
}
