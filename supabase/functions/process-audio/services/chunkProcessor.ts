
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
export function splitBase64IntoChunks(base64Data: string, maxChunkSize = 4 * 1024 * 1024): string[] {
  // Clean the base64 data if it has a data URL prefix
  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  
  // Base64 uses about 4 characters to represent 3 bytes
  // So we need to adjust the chunk size accordingly
  const charactersPerChunk = Math.floor(maxChunkSize * 4 / 3);
  
  // Add a small overlap between chunks to avoid cutting words
  const overlap = 100; // Characters of overlap
  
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
  chunkStats: { total: number; successful: number; failed: number }
}> {
  let fullTranscription = '';
  let detectedLanguage = 'en';
  const chunkStats = { total: chunks.length, successful: 0, failed: 0 };
  const failedChunks: { index: number, retries: number }[] = [];
  
  // Process all chunks first pass
  console.log(`Starting initial processing of ${chunks.length} chunks...`);
  
  for (let i = 0; i < chunks.length; i++) {
    console.log(`Processing chunk ${i+1}/${chunks.length}`);
    try {
      // Add some progress tracking
      const startTime = performance.now();
      
      const { text: chunkTranscription, language } = await transcribeWithWhisper(chunks[i], fileType);
      
      const processingTime = performance.now() - startTime;
      
      // Log chunk details
      console.log(`Chunk ${i+1} transcription completed in ${processingTime.toFixed(0)}ms: ${chunkTranscription.length} chars`);
      console.log(`Chunk ${i+1} language: ${language}`);
      console.log(`Chunk ${i+1} sample: "${chunkTranscription.substring(0, 50)}..."`);
      
      fullTranscription += chunkTranscription + ' ';
      chunkStats.successful++;
      
      // Use the language detected in the first chunk
      if (i === 0) {
        detectedLanguage = language;
        console.log(`Setting primary language to: ${language}`);
      }
    } catch (error) {
      console.error(`Error processing chunk ${i+1}:`, error);
      failedChunks.push({ index: i, retries: 0 });
      chunkStats.failed++;
    }
  }
  
  // Retry failed chunks
  if (failedChunks.length > 0) {
    console.log(`Retrying ${failedChunks.length} failed chunks...`);
    
    for (const failedChunk of failedChunks) {
      let retryCount = 0;
      let success = false;
      
      while (retryCount < MAX_RETRIES && !success) {
        retryCount++;
        console.log(`Retry ${retryCount}/${MAX_RETRIES} for chunk ${failedChunk.index + 1}`);
        
        try {
          const { text: chunkTranscription } = await transcribeWithWhisper(chunks[failedChunk.index], fileType);
          
          // Find the appropriate position to insert this chunk
          // Based on chunk index, we need to place it in the correct position in the full transcription
          const estimatedChunkSize = fullTranscription.length / chunkStats.successful;
          const insertPosition = Math.min(
            Math.floor(failedChunk.index * estimatedChunkSize),
            fullTranscription.length
          );
          
          // Insert the chunk at the appropriate position
          fullTranscription = 
            fullTranscription.substring(0, insertPosition) + 
            chunkTranscription + ' ' + 
            fullTranscription.substring(insertPosition);
          
          console.log(`Retry succeeded for chunk ${failedChunk.index + 1}, added ${chunkTranscription.length} chars`);
          
          chunkStats.successful++;
          chunkStats.failed--;
          success = true;
        } catch (error) {
          console.error(`Retry ${retryCount} failed for chunk ${failedChunk.index + 1}:`, error);
        }
      }
      
      if (!success) {
        console.error(`All retries failed for chunk ${failedChunk.index + 1}`);
      }
    }
  }
  
  console.log(`Chunk processing completed: ${chunkStats.successful}/${chunkStats.total} chunks processed successfully`);
  console.log(`Total transcription length: ${fullTranscription.length} characters`);
  
  return {
    fullTranscription,
    language: detectedLanguage,
    chunkStats
  };
}
