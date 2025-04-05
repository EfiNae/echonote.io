
/**
 * Validates the detected language based on the content
 * @param detectedLanguage The language code detected by Whisper
 * @param textSample A sample of the transcribed text for additional validation
 * @returns The validated language code
 */
export function validateLanguageDetection(detectedLanguage: string, textSample: string): string {
  // If no language is detected, default to English
  if (!detectedLanguage) {
    return "en";
  }
  
  // Simple Hebrew detection (if text contains Hebrew characters)
  if (detectHebrewText(textSample)) {
    return "he";
  }
  
  // Simple Arabic detection
  if (detectArabicText(textSample)) {
    return "ar";
  }
  
  return detectedLanguage;
}

/**
 * Detects if text contains RTL characters
 * @param text The text to check
 * @returns True if RTL characters are detected
 */
export function detectRTLText(text: string): boolean {
  if (!text) return false;
  
  // Regular expression for RTL characters (Hebrew, Arabic, etc.)
  const rtlCharacters = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlCharacters.test(text);
}

/**
 * Detects if text contains Hebrew characters
 * @param text The text to check
 * @returns True if Hebrew characters are detected
 */
export function detectHebrewText(text: string): boolean {
  if (!text) return false;
  
  // Regular expression for Hebrew characters
  const hebrewCharacters = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
  return hebrewCharacters.test(text);
}

/**
 * Detects if text contains Arabic characters
 * @param text The text to check
 * @returns True if Arabic characters are detected
 */
function detectArabicText(text: string): boolean {
  if (!text) return false;
  
  // Regular expression for Arabic characters
  const arabicCharacters = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  return arabicCharacters.test(text);
}
