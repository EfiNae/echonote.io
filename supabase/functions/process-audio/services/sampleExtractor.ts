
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
  const numSections = 12; // Increased from 10 to 12 sections for even better coverage
  const sectionLength = Math.floor(maxLength / numSections);
  const overlap = Math.floor(sectionLength * 0.2); // 20% overlap between sections
  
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
      const firstPeriod = section.indexOf('. ');
      if (firstPeriod !== -1 && firstPeriod < 100) {
        startPos = firstPeriod + 2;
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
  
  return processed === totalChunks;
}
