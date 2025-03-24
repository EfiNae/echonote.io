
// Language detection and validation utilities

/**
 * Detects if text contains RTL (Right-to-Left) language characters like Hebrew or Arabic
 * @param text The text to analyze
 * @returns Boolean indicating if RTL characters were detected
 */
export function detectRTLText(text: string): boolean {
  const hebrewArabicRegex = /[\u0590-\u05FF\u0600-\u06FF]/;
  return hebrewArabicRegex.test(text);
}

/**
 * Detects if text specifically contains Hebrew characters
 * @param text The text to analyze
 * @returns Boolean indicating if Hebrew characters were detected
 */
export function detectHebrewText(text: string): boolean {
  const hebrewRegex = /[\u0590-\u05FF]/;
  return hebrewRegex.test(text);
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
  
  // Detect Hebrew or Arabic characters
  if (detectRTLText(textSample) && detectedLanguage === "en") {
    console.warn("WARNING: Text contains Hebrew/Arabic characters but language was detected as English");
    
    // Determine if it's Hebrew
    if (detectHebrewText(textSample)) {
      console.log("Overriding detected language to Hebrew (he)");
      return "he";
    }
  }
  
  return detectedLanguage;
}
