
/**
 * Utility for processing audio data in chunks
 */
import { transcribeWithWhisper } from "../whisperService.ts";

/**
 * Split base64 into manageable chunks for processing
 * @param base64Data Base64-encoded audio data
 * @param maxChunkSize Maximum size per chunk in bytes
 * @returns Array of base64 string chunks
 */
export function splitBase64IntoChunks(base64Data: string, maxChunkSize = 2 * 1024 * 1024): string[] {
  // Base64 uses about 4 characters to represent 3 bytes
  // So we need to adjust the chunk size accordingly
  const charactersPerChunk = Math.floor(maxChunkSize * 4 / 3);
  
  // Create chunks with some overlap to avoid losing words between chunks
  const chunks = [];
  // Use a 15% overlap between chunks to prevent words being cut off
  const overlapChars = Math.floor(charactersPerChunk * 0.15);
  
  let startPos = 0;
  while (startPos < base64Data.length) {
    const endPos = Math.min(startPos + charactersPerChunk, base64Data.length);
    chunks.push(base64Data.slice(startPos, endPos));
    // Move start position forward, but account for overlap
    startPos = endPos - overlapChars;
    // Don't allow negative progress
    if (startPos >= endPos) break;
  }
  
  console.log(`Split base64 data (${base64Data.length} chars) into ${chunks.length} chunks with overlap`);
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
}> {
  let fullTranscription = '';
  let detectedLanguage = 'en';
  let failedChunks = 0;
  
  // Process chunks sequentially to avoid overwhelming the Whisper API
  for (let i = 0; i < chunks.length; i++) {
    console.log(`Processing chunk ${i+1}/${chunks.length} (${chunks[i].length} chars)`);
    
    // Add retries for each chunk
    let retries = 0;
    const maxRetries = 3;
    let success = false;
    
    while (!success && retries <= maxRetries) {
      try {
        if (retries > 0) {
          console.log(`Retry #${retries} for chunk ${i+1}`);
          // Add a short delay between retries to avoid overwhelming the API
          await new Promise(resolve => setTimeout(resolve, 1000 * retries));
        }
        
        const { text: chunkTranscription, language } = await transcribeWithWhisper(chunks[i], fileType);
        
        // Only append if we got actual content
        if (chunkTranscription && chunkTranscription.trim().length > 0) {
          fullTranscription += chunkTranscription + ' ';
          console.log(`Chunk ${i+1} transcription added (${chunkTranscription.length} chars)`);
          
          // Use the language detected in the first successful chunk
          if (i === 0 || detectedLanguage === 'en') {
            detectedLanguage = language;
          }
          
          success = true;
        } else {
          throw new Error("Empty transcription received from Whisper API");
        }
      } catch (error) {
        console.error(`Error processing chunk ${i+1} (attempt ${retries+1}/${maxRetries+1}):`, error);
        retries++;
        
        // If we've exhausted retries, increment failed chunks count but continue with other chunks
        if (retries > maxRetries) {
          failedChunks++;
          console.warn(`Failed to process chunk ${i+1} after ${maxRetries+1} attempts. Continuing with next chunk.`);
          break;
        }
      }
    }
    
    // Add a small delay between chunk processing to avoid rate limits
    if (i < chunks.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  console.log(`Processed ${chunks.length - failedChunks} chunks successfully. ${failedChunks} chunks failed.`);
  
  // Verify that we got enough transcription data
  if (!fullTranscription.trim()) {
    throw new Error("No transcription data was generated from any of the chunks");
  }
  
  if (failedChunks > chunks.length / 2) {
    console.warn(`Over 50% of chunks failed (${failedChunks}/${chunks.length}). Transcription may be incomplete.`);
  }
  
  return {
    fullTranscription: fullTranscription.trim(),
    language: detectedLanguage
  };
}
