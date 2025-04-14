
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
export function splitBase64IntoChunks(base64Data: string, maxChunkSize = 500 * 1024): string[] {
  // Base64 uses about 4 characters to represent 3 bytes
  // Using much smaller chunks (500KB instead of 1MB) to reduce memory pressure
  const charactersPerChunk = Math.floor(maxChunkSize * 4 / 3);
  
  // Create chunks with some overlap to avoid losing words between chunks
  const chunks = [];
  // Increase overlap to 20% to ensure no words get cut off between chunks
  const overlapChars = Math.floor(charactersPerChunk * 0.2);
  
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
  
  // For extremely large files (many chunks), process only representative samples
  const isVeryLargeFile = chunks.length > 15;
  const chunksToProcess = isVeryLargeFile ? 
    selectRepresentativeChunks(chunks) : chunks;
  
  if (isVeryLargeFile) {
    console.log(`Very large file detected (${chunks.length} chunks). Processing ${chunksToProcess.length} representative chunks instead.`);
  }
  
  // To avoid memory issues, process chunks sequentially with delays between
  for (let i = 0; i < chunksToProcess.length; i++) {
    console.log(`Processing chunk ${i+1}/${chunksToProcess.length} (${chunksToProcess[i].length} chars)`);
    
    // Add retries for each chunk
    let retries = 0;
    const maxRetries = 3; // Increased from 2
    let success = false;
    
    while (!success && retries <= maxRetries) {
      try {
        if (retries > 0) {
          console.log(`Retry #${retries} for chunk ${i+1}`);
          // Add a delay between retries to allow resources to free up
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          // Force garbage collection if available
          // @ts-ignore: Runtime forced GC if available
          if (typeof Deno !== 'undefined' && Deno.gc) Deno.gc();
        }
        
        // Track memory usage before transcription
        const memoryStats = Deno.memoryUsage();
        console.log(`Memory before chunk ${i+1}: RSS=${Math.round(memoryStats.rss/1024/1024)}MB, Heap=${Math.round(memoryStats.heapUsed/1024/1024)}/${Math.round(memoryStats.heapTotal/1024/1024)}MB`);
        
        const { text: chunkTranscription, language } = await transcribeWithWhisper(chunksToProcess[i], fileType);
        
        // Only append if we got actual content
        if (chunkTranscription && chunkTranscription.trim().length > 0) {
          if (isVeryLargeFile) {
            // For very large files, add section markers to identify chunks
            fullTranscription += `\n[SECTION ${i+1}]\n${chunkTranscription}\n`;
          } else {
            fullTranscription += chunkTranscription + ' ';
          }
          
          console.log(`Chunk ${i+1} transcription added (${chunkTranscription.length} chars)`);
          
          // Use the language detected in the first successful chunk
          if (i === 0 || detectedLanguage === 'en') {
            detectedLanguage = language;
          }
          
          success = true;
          
          // Force garbage collection between chunks
          chunksToProcess[i] = ''; // Clear the processed chunk
          
          // Add a delay between chunks to allow memory to be freed
          await new Promise(resolve => setTimeout(resolve, 500));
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
    
    // Force garbage collection after each chunk is processed
    // @ts-ignore: Runtime forced GC if available
    if (typeof Deno !== 'undefined' && Deno.gc) Deno.gc();
  }
  
  console.log(`Processed ${chunksToProcess.length - failedChunks} chunks successfully. ${failedChunks} chunks failed.`);
  
  // Verify that we got enough transcription data
  if (!fullTranscription.trim()) {
    throw new Error("No transcription data was generated from any of the chunks");
  }
  
  if (failedChunks > chunksToProcess.length / 2) {
    console.warn(`Over 50% of chunks failed (${failedChunks}/${chunksToProcess.length}). Transcription may be incomplete.`);
  }
  
  return {
    fullTranscription: fullTranscription.trim(),
    language: detectedLanguage
  };
}

/**
 * Selects representative chunks from a large array of chunks
 * @param chunks Array of all chunks
 * @returns Smaller array of representative chunks
 */
function selectRepresentativeChunks(chunks: string[]): string[] {
  if (chunks.length <= 8) return chunks;
  
  // Select chunks from different parts of the file to get a representative sample
  const selectedChunks = [
    chunks[0], // Beginning
    chunks[Math.floor(chunks.length * 0.1)], // 10% in
    chunks[Math.floor(chunks.length * 0.25)], // 25% in
    chunks[Math.floor(chunks.length * 0.5)], // Middle
    chunks[Math.floor(chunks.length * 0.75)], // 75% in
    chunks[Math.floor(chunks.length * 0.9)], // 90% in
    chunks[chunks.length - 1] // End
  ];
  
  return selectedChunks;
}
