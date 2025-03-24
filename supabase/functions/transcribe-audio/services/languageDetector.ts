
// Language detection and validation utilities

/**
 * Detects if text contains RTL (Right-to-Left) language characters like Hebrew or Arabic
 * @param text The text to analyze
 * @returns Boolean indicating if RTL characters were detected
 */
export function detectRTLText(text: string): boolean {
  if (!text) return false;
  
  // Enhanced regex for RTL languages with improved detection
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  
  // Count the number of RTL characters
  const sampleText = text.substring(0, 300); // Take a larger sample
  const rtlMatches = sampleText.match(rtlRegex) || [];
  const rtlCharCount = rtlMatches.length;
  
  console.log('RTL detection details:', {
    textSample: text.substring(0, 30) + '...',
    rtlCharCount,
    textLength: sampleText.length,
    percentage: (rtlCharCount / sampleText.length) * 100
  });
  
  // Lower threshold: if more than 5% of the characters are RTL, consider it an RTL text
  // This makes us more sensitive to detecting RTL content
  return rtlCharCount > 0 && (rtlCharCount / sampleText.length) > 0.05;
}

/**
 * Detects if text specifically contains Hebrew characters
 * @param text The text to analyze
 * @returns Boolean indicating if Hebrew characters were detected
 */
export function detectHebrewText(text: string): boolean {
  if (!text) return false;
  
  // More specific Hebrew regex
  const hebrewRegex = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
  
  // Count the number of Hebrew characters
  const sampleText = text.substring(0, 300);
  const hebrewMatches = sampleText.match(hebrewRegex) || [];
  const hebrewCharCount = hebrewMatches.length;
  
  console.log('Hebrew detection details:', {
    textSample: text.substring(0, 30) + '...',
    hebrewCharCount,
    textLength: sampleText.length,
    percentage: (hebrewCharCount / sampleText.length) * 100
  });
  
  // Lower threshold: if more than 5% of the characters are Hebrew, consider it a Hebrew text
  return hebrewCharCount > 0 && (hebrewCharCount / sampleText.length) > 0.05;
}

/**
 * Validates and potentially corrects the detected language based on text content
 * @param detectedLanguage The language code detected by the API
 * @param textSample A sample of the transcribed text for validation
 * @returns The validated or corrected language code
 */
export function validateLanguageDetection(detectedLanguage: string, textSample: string): string {
  console.log(`Validating language detection: detected as ${detectedLanguage}`);
  console.log(`Text sample: ${textSample.substring(0, 50)}`);
  
  // Always check for RTL regardless of detected language
  if (detectRTLText(textSample)) {
    console.log("Text contains RTL characters");
    
    // Detect Hebrew specifically
    if (detectHebrewText(textSample)) {
      console.log("Overriding detected language to Hebrew (he)");
      return "he";
    }
    
    // For other RTL languages that aren't Hebrew
    if (detectedLanguage === "en") {
      console.warn("WARNING: Text contains RTL characters but language was detected as English");
      // Default to Arabic if it's RTL but not Hebrew and was detected as English
      console.log("Defaulting to Arabic (ar) since it's RTL but not Hebrew");
      return "ar";
    }
  }
  
  return detectedLanguage;
}
