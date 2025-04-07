/**
 * Detects if text contains Hebrew characters
 * @param text The text to check for Hebrew characters
 * @returns Boolean indicating if Hebrew characters were detected
 */
export function detectHebrewText(text: string): boolean {
  // Hebrew Unicode range: \u0590-\u05FF
  const hebrewRegex = /[\u0590-\u05FF]/;
  return hebrewRegex.test(text);
}

/**
 * Detects if text contains RTL characters
 * @param text The text to check for RTL characters
 * @returns Boolean indicating if RTL characters were detected
 */
export function detectRTLText(text: string): boolean {
  // RTL Unicode ranges include Hebrew, Arabic, Syriac, etc.
  const rtlRegex = /[\u0590-\u07FF\u08A0-\u08FF\u200F\u202B\u202E\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  return rtlRegex.test(text);
}

/**
 * Validates the detected language by analyzing text content
 * @param detectedLanguage The language code detected by the API
 * @param textSample A sample of the text content
 * @returns The validated language code
 */
export function validateLanguageDetection(detectedLanguage: string, textSample: string): string {
  // If Hebrew characters are detected, always return 'he'
  if (detectHebrewText(textSample)) {
    return 'he';
  }
  
  // For RTL text where specific language isn't Hebrew, default to Arabic
  if (detectRTLText(textSample) && detectedLanguage !== 'he') {
    return 'ar';
  }
  
  // Otherwise, trust the detected language
  return detectedLanguage;
}
