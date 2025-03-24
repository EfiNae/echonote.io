
// Language detection and validation utilities

/**
 * Detects if text contains RTL (Right-to-Left) language characters like Hebrew or Arabic
 * @param text The text to analyze
 * @returns Boolean indicating if RTL characters were detected
 */
export function detectRTLText(text: string): boolean {
  if (!text) return false;
  
  // Enhanced regex for RTL languages with super sensitive detection
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  
  // Even a single Hebrew/Arabic character should trigger RTL mode
  const hasRTLChars = rtlRegex.test(text);
  
  console.log('RTL detection details:', {
    textSample: text.substring(0, 30) + '...',
    hasRTLChars,
    textLength: text.length
  });
  
  // Any RTL character presence should trigger RTL mode
  return hasRTLChars;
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
  
  // Even a single Hebrew character should trigger Hebrew detection
  const hasHebrewChars = hebrewRegex.test(text);
  
  console.log('Hebrew detection details:', {
    textSample: text.substring(0, 30) + '...',
    hasHebrewChars,
    textLength: text.length
  });
  
  // Any Hebrew character presence should trigger Hebrew detection
  return hasHebrewChars;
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
  
  // ALWAYS check for RTL/Hebrew regardless of detected language
  if (detectHebrewText(textSample)) {
    console.log("Hebrew text detected! Overriding to Hebrew (he)");
    return "he";
  }
  
  if (detectRTLText(textSample)) {
    console.log("RTL text detected! Checking specific language");
    
    // If it's not Hebrew but has RTL characters, it's likely Arabic
    console.log("Defaulting to Arabic (ar) for non-Hebrew RTL text");
    return "ar";
  }
  
  return detectedLanguage;
}
