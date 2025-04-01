
// Function to split long transcriptions into manageable chunks
export function chunkTranscription(transcription: string, maxChunkSize: number = 8000): string[] {
  // For short transcriptions, don't bother chunking
  if (transcription.length <= maxChunkSize * 0.9) {
    return [transcription];
  }

  // Set a minimum threshold for chunking (to avoid too many small chunks)
  const optimalChunkSize = Math.max(maxChunkSize * 0.9, 7500); // Target 90% of max or at least 7500 chars
  
  // Find sentence boundaries to split at
  const chunks: string[] = [];
  let startIndex = 0;
  let accumulatedText = '';

  while (startIndex < transcription.length) {
    // Determine maximum possible end position for this chunk
    let endIndex = Math.min(startIndex + optimalChunkSize, transcription.length);
    
    if (endIndex < transcription.length) {
      // Look for a clean sentence break within the next 100 chars after the optimal chunk size
      const searchWindowEnd = Math.min(endIndex + 100, transcription.length);
      const searchText = transcription.substring(endIndex, searchWindowEnd);
      const sentenceBreakMatch = searchText.match(/[.!?]\s/);
      
      if (sentenceBreakMatch) {
        // Found a sentence break, adjust endIndex to include it
        endIndex = endIndex + sentenceBreakMatch.index + 2; // +2 for the punctuation and space
      } else {
        // If no sentence break found, look for a space as a fallback
        const spaceMatch = searchText.match(/\s/);
        if (spaceMatch) {
          endIndex = endIndex + spaceMatch.index + 1;
        }
        // If no space found, just use the calculated endIndex
      }
    }
    
    // Extract the chunk and add to our collection
    const chunk = transcription.substring(startIndex, endIndex);
    chunks.push(chunk);
    
    // Move to the next chunk
    startIndex = endIndex;
  }

  // Combine very small chunks with their neighbors
  const mergedChunks: string[] = [];
  let currentChunk = '';
  
  for (let i = 0; i < chunks.length; i++) {
    // If this chunk is small and not the last one
    if (chunks[i].length < maxChunkSize * 0.3 && i < chunks.length - 1) {
      // Accumulate this small chunk
      currentChunk += chunks[i];
    } else {
      // Add the current chunk (if any) plus this chunk
      mergedChunks.push(currentChunk + chunks[i]);
      currentChunk = '';
    }
  }
  
  // Add any remaining accumulated text
  if (currentChunk) {
    mergedChunks.push(currentChunk);
  }

  console.log(`Split transcription into ${mergedChunks.length} optimized chunks (target size: ${optimalChunkSize} chars)`);
  console.log(`Chunk sizes: ${mergedChunks.map(chunk => chunk.length).join(', ')}`);
  
  return mergedChunks;
}

// Function to verify the summary is complete and not truncated
export function isCompleteSummary(summary: string): boolean {
  // Check if the summary has at least 2 bullet points and ends properly
  const bulletPointCount = (summary.match(/•/g) || []).length;
  const hasProperEnding = !summary.endsWith('...') && 
                        !summary.match(/\*\*[^*]*$/) && // Doesn't end with unclosed bold marker
                        !summary.match(/^.*•[^•]*$/); // Doesn't end with just one bullet point
  
  console.log(`Summary verification: ${bulletPointCount} bullet points, proper ending: ${hasProperEnding}`);
  return bulletPointCount >= 2 && hasProperEnding;
}

