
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
export function splitBase64IntoChunks(base64Data: string, maxChunkSize = 5 * 1024 * 1024): string[] {
  // Base64 uses about 4 characters to represent 3 bytes
  // So we need to adjust the chunk size accordingly
  const charactersPerChunk = Math.floor(maxChunkSize * 4 / 3);
  
  const chunks = [];
  for (let i = 0; i < base64Data.length; i += charactersPerChunk) {
    chunks.push(base64Data.slice(i, i + charactersPerChunk));
  }
  
  console.log(`Split base64 data (${base64Data.length} chars) into ${chunks.length} chunks`);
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
  
  for (let i = 0; i < chunks.length; i++) {
    console.log(`Processing chunk ${i+1}/${chunks.length}`);
    try {
      const { text: chunkTranscription, language } = await transcribeWithWhisper(chunks[i], fileType);
      fullTranscription += chunkTranscription + ' ';
      console.log(`Chunk ${i+1} transcription added (${chunkTranscription.length} chars)`);
      
      // Use the language detected in the first chunk
      if (i === 0) {
        detectedLanguage = language;
      }
    } catch (error) {
      console.error(`Error processing chunk ${i+1}:`, error);
      // Continue with other chunks even if one fails
    }
  }
  
  return {
    fullTranscription,
    language: detectedLanguage
  };
}
