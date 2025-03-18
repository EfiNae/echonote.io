
import { processAudioInChunks } from '@/utils/audioProcessing';

/**
 * Splits a large audio file (base64 encoded) into smaller chunks suitable for Whisper API
 * Each chunk will be less than the specified maxChunkSize
 */
export const splitAudioFile = async (
  base64Audio: string,
  maxChunkSize: number = 24 * 1024 * 1024, // Slightly smaller than 25MB to be safe
  overlap: number = 500000 // Overlap in bytes to ensure no speech is cut at boundaries
): Promise<string[]> => {
  console.log(`Splitting audio file of size ${Math.round(base64Audio.length * 0.75 / 1024 / 1024)}MB into chunks of max ${Math.round(maxChunkSize / 1024 / 1024)}MB`);
  
  // Calculate effective chunk size accounting for overlap
  const effectiveChunkSize = maxChunkSize - overlap;
  
  // Convert base64 to binary data size (base64 is ~4/3 the size of binary)
  const base64Size = base64Audio.length;
  const binarySize = base64Size * 0.75;
  
  // If file is small enough, return it as a single chunk
  if (binarySize <= maxChunkSize) {
    return [base64Audio];
  }
  
  const chunks: string[] = [];
  let position = 0;
  
  // Split the base64 string into overlapping chunks
  while (position < base64Audio.length) {
    // Calculate end position with overlap
    let endPosition = Math.min(
      position + Math.ceil(effectiveChunkSize / 0.75), // Convert binary size to base64 size
      base64Audio.length
    );
    
    // Add overlap if not the last chunk
    if (endPosition < base64Audio.length) {
      endPosition = Math.min(
        endPosition + Math.ceil(overlap / 0.75), // Convert binary size to base64 size
        base64Audio.length
      );
    }
    
    const chunk = base64Audio.substring(position, endPosition);
    chunks.push(chunk);
    
    // Move position forward by effective chunk size (accounting for overlap)
    position += Math.ceil(effectiveChunkSize / 0.75);
  }
  
  console.log(`Split audio into ${chunks.length} chunks of approximately equal size`);
  
  return chunks;
};
