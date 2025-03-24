
// Function to split long transcriptions into manageable chunks
export function chunkTranscription(transcription: string, maxChunkSize: number = 8000): string[] {
  if (transcription.length <= maxChunkSize) {
    return [transcription];
  }

  // Find sentence boundaries to split at
  const chunks: string[] = [];
  let startIndex = 0;

  while (startIndex < transcription.length) {
    let endIndex = Math.min(startIndex + maxChunkSize, transcription.length);
    
    // Try to find sentence boundary (., !, ?) to make a clean cut
    if (endIndex < transcription.length) {
      const possibleEndIndex = transcription.substring(startIndex, endIndex + 100)
        .search(/[.!?]\s/);
      
      if (possibleEndIndex > 0) {
        endIndex = startIndex + possibleEndIndex + 2; // +2 to include the punctuation and space
      }
    }
    
    chunks.push(transcription.substring(startIndex, endIndex));
    startIndex = endIndex;
  }

  console.log(`Split transcription into ${chunks.length} chunks (max size: ${maxChunkSize} chars)`);
  return chunks;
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
