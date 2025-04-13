
/**
 * Utility for extracting representative samples from transcriptions
 */

/**
 * Extracts a representative sample from a long transcription by 
 * taking sections from different parts of the content with overlap
 * 
 * @param transcription The full transcription text
 * @param maxLength Maximum desired length of the sample
 * @returns A representative sample of the transcription
 */
export function extractRepresentativeSample(transcription: string, maxLength = 25000): string {
  if (transcription.length <= maxLength) {
    return transcription;
  }
  
  // For very long transcriptions, take more strategic samples
  // with better distributed sampling to capture more content
  const numSections = 18; // Increased from 12 to 18 sections for better coverage
  const sectionLength = Math.floor(maxLength / numSections);
  const overlap = Math.floor(sectionLength * 0.35); // Increased from 20% to 35% overlap
  
  let sample = '';
  
  // Calculate positions for our samples throughout the recording
  for (let i = 0; i < numSections; i++) {
    // Calculate position with more even distribution and overlap
    const segmentSize = (transcription.length - sectionLength) / (numSections - 1);
    const position = Math.floor(i * segmentSize);
    
    // Extract this section
    const section = transcription.substring(
      position, 
      position + sectionLength + (i < numSections - 1 ? overlap : 0)
    );
    
    // Find a good starting point (beginning of a sentence when possible)
    let startPos = 0;
    if (i > 0) {
      // Look for a sentence boundary
      const firstPeriod = section.indexOf('. ');
      if (firstPeriod !== -1 && firstPeriod < 150) { // Increased from 100 to 150
        startPos = firstPeriod + 2;
      } else {
        // If no sentence boundary, try to find a word boundary
        const words = section.split(' ');
        if (words.length > 3) { // Skip a few words to avoid fragmentation
          startPos = section.indexOf(' ') + 1;
          startPos = section.indexOf(' ', startPos) + 1;
        }
      }
    }
    
    // Add a section marker and the extract, ensure we're not cutting in the middle of a word
    const sectionText = section.substring(startPos);
    sample += `\n\n[SECTION ${i+1}]\n${sectionText}`;
  }
  
  console.log(`Original transcription: ${transcription.length} chars, sample: ${sample.length} chars (${Math.round(sample.length/transcription.length*100)}%)`);
  console.log(`Sample distribution: ${numSections} sections with ${sectionLength} chars each and ${overlap} chars overlap`);
  
  return sample;
}

/**
 * Validates that we have complete coverage of audio
 * @param chunks Array of processed chunks
 * @param totalChunks Expected total number of chunks
 * @returns Whether all chunks were processed successfully
 */
export function validateChunkCoverage(chunks: string[], totalChunks: number): boolean {
  const processed = chunks.length;
  const coverage = (processed / totalChunks) * 100;
  
  console.log(`Chunk coverage: ${processed}/${totalChunks} chunks (${coverage.toFixed(1)}%)`);
  
  // For low coverage, provide a more detailed warning
  if (coverage < 90) {
    console.warn(`WARNING: Low chunk coverage (${coverage.toFixed(1)}%)! This may result in incomplete transcription.`);
    console.warn(`Processed ${processed} chunks out of ${totalChunks} expected chunks.`);
  }
  
  return processed === totalChunks;
}

/**
 * Creates a diagnostic report for chunk processing
 * @param chunks The chunks that were processed
 * @param failedChunks Information about chunks that failed
 * @returns A diagnostic report string
 */
export function createChunkDiagnostics(chunks: string[], failedChunks: any[] = []): string {
  const chunkLengths = chunks.map(c => c.length);
  const avgChunkLength = chunkLengths.reduce((a, b) => a + b, 0) / chunks.length;
  
  const report = `
Chunk Processing Diagnostics:
----------------------------
Total chunks processed: ${chunks.length}
Failed chunks: ${failedChunks.length}
Average chunk length: ${Math.round(avgChunkLength)} characters
Smallest chunk: ${Math.min(...chunkLengths)} characters
Largest chunk: ${Math.max(...chunkLengths)} characters
${failedChunks.length > 0 ? `
Failed chunk details:
${failedChunks.map(f => `  - Chunk ${f.index}: ${f.error}`).join('\n')}` : ''}
  `;
  
  console.log(report);
  return report;
}
