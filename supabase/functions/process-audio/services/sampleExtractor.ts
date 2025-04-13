
/**
 * Utility for extracting representative samples from transcriptions
 */

/**
 * Extracts a representative sample from a long transcription by 
 * taking sections from different parts of the content
 * 
 * @param transcription The full transcription text
 * @param maxLength Maximum desired length of the sample
 * @returns A representative sample of the transcription
 */
export function extractRepresentativeSample(transcription: string, maxLength = 20000): string {
  if (transcription.length <= maxLength) {
    return transcription;
  }
  
  // For very long transcriptions, take more strategic samples
  // to better represent the full content
  const numSections = 8; // Increased from 5 to 8 sections for more comprehensive sampling
  const sectionLength = Math.floor(maxLength / numSections);
  
  let sample = '';
  
  // Calculate positions for our samples throughout the recording
  for (let i = 0; i < numSections; i++) {
    const position = Math.floor((transcription.length - sectionLength) * (i / (numSections - 1)));
    
    // Extract this section
    const section = transcription.substring(position, position + sectionLength);
    
    // Find a good starting point (beginning of a sentence when possible)
    let startPos = 0;
    if (i > 0) {
      const firstPeriod = section.indexOf('. ');
      if (firstPeriod !== -1 && firstPeriod < 100) {
        startPos = firstPeriod + 2;
      }
    }
    
    // Add a section marker and the extract
    sample += `\n\n[SECTION ${i+1}]\n${section.substring(startPos)}`;
  }
  
  return sample;
}
