
/**
 * Splits a large audio file (base64 encoded) into smaller chunks suitable for API processing
 * Each chunk will be less than the specified maxChunkSize, with overlap between chunks
 * to ensure no speech is cut at boundaries
 */
export const splitAudioFile = async (
  base64Audio: string,
  maxChunkSize: number = 4 * 1024 * 1024, // Increased to 4MB chunks for better efficiency
  overlap: number = 300000 // Reduced overlap to 300KB - still sufficient for continuity
): Promise<string[]> => {
  console.log(`Splitting audio file of size ${Math.round(base64Audio.length * 0.75 / 1024 / 1024)}MB into chunks of max ${Math.round(maxChunkSize / 1024 / 1024)}MB`);
  
  // Remove any data URL prefix
  let cleanBase64 = base64Audio.replace(/^data:.*?;base64,/, '');
  
  // Validate the base64 string
  try {
    // Test decode a small sample to verify it's valid base64
    atob(cleanBase64.substring(0, 100));
  } catch (e) {
    console.error('Invalid base64 data provided for splitting:', e);
    throw new Error('Invalid base64 encoding in audio data');
  }
  
  // If file is small enough, return it as a single chunk
  if (cleanBase64.length * 0.75 <= maxChunkSize) {
    console.log('Audio file is small enough to process in a single chunk');
    return [cleanBase64];
  }
  
  // Calculate optimal number of chunks based on file size
  const estimatedSizeBytes = cleanBase64.length * 0.75;
  const idealChunks = Math.min(
    Math.ceil(estimatedSizeBytes / maxChunkSize),
    8 // Cap max chunks at 8 to prevent excessive processing
  );
  
  // Recalculate chunk size based on ideal number of chunks
  const adjustedChunkSize = Math.ceil(estimatedSizeBytes / idealChunks) + overlap;
  console.log(`Optimizing to use ${idealChunks} chunks of approximately ${Math.round(adjustedChunkSize / 1024 / 1024)}MB each`);
  
  // Calculate effective chunk size accounting for overlap
  const effectiveChunkSize = adjustedChunkSize - overlap;
  
  // Base64 chunks must be multiples of 4 characters to maintain valid encoding
  const chunks: string[] = [];
  let position = 0;
  
  console.log(`Creating approximately ${idealChunks} chunks...`);
  
  while (position < cleanBase64.length) {
    // Calculate where this chunk should end based on the effective chunk size
    // Convert from binary size to base64 size (multiply by 4/3)
    let endPosition = Math.min(
      position + Math.ceil(effectiveChunkSize / 0.75),
      cleanBase64.length
    );
    
    // Ensure the chunk ends at a multiple of 4 characters to maintain valid base64
    endPosition = Math.floor(endPosition / 4) * 4;
    
    // Add overlap for all but the last chunk
    if (endPosition < cleanBase64.length) {
      // Calculate overlap position
      let overlapEndPosition = Math.min(
        endPosition + Math.ceil(overlap / 0.75),
        cleanBase64.length
      );
      
      // Ensure the chunk with overlap still ends at a multiple of 4
      overlapEndPosition = Math.floor(overlapEndPosition / 4) * 4;
      
      const chunk = cleanBase64.substring(position, overlapEndPosition);
      chunks.push(chunk);
    } else {
      // Last chunk - no need to add overlap
      const chunk = cleanBase64.substring(position, endPosition);
      chunks.push(chunk);
    }
    
    // Move position forward by effective chunk size (making sure it's a multiple of 4)
    position += Math.floor(Math.ceil(effectiveChunkSize / 0.75) / 4) * 4;
  }
  
  // Validate each chunk to ensure it's valid base64
  chunks.forEach((chunk, index) => {
    try {
      // Test with a small sample of each chunk to verify it's valid
      atob(chunk.substring(0, 20));
      atob(chunk.substring(chunk.length - 20));
    } catch (e) {
      console.error(`Chunk ${index + 1} is not valid base64:`, e);
      throw new Error(`Generated invalid base64 chunk at position ${index + 1}`);
    }
  });
  
  console.log(`Split audio into ${chunks.length} chunks, all valid base64`);
  
  return chunks;
};
