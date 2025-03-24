
/**
 * Utilities for formatting transcript text
 */

/**
 * Format transcript into paragraphs with proper spacing and structure
 * @param text The transcript text to format
 * @returns Array of formatted paragraphs
 */
export const formatTranscript = (text: string): string[] => {
  // Split by sentences, add periods if missing
  const sentences = text.split(/(?<=[.!?])\s+/);
  
  // Group sentences into paragraphs (roughly 3-5 sentences per paragraph)
  const paragraphs = [];
  let currentParagraph = '';
  
  sentences.forEach((sentence, index) => {
    // Add period if sentence doesn't end with punctuation
    const cleanedSentence = sentence.trim();
    const formattedSentence = /[.!?]$/.test(cleanedSentence) ? cleanedSentence : `${cleanedSentence}.`;
    
    currentParagraph += formattedSentence + ' ';
    
    // Start a new paragraph after every ~3-5 sentences or on speaker change
    if ((index + 1) % 4 === 0 || /^[A-Z][A-Z\s]+:/.test(sentences[index + 1] || '')) {
      paragraphs.push(currentParagraph.trim());
      currentParagraph = '';
    }
  });
  
  // Add the last paragraph if not empty
  if (currentParagraph.trim()) {
    paragraphs.push(currentParagraph.trim());
  }
  
  return paragraphs;
};
