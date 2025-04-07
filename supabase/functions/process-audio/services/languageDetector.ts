
// Language detection and validation utilities

/**
 * Validates the detected language based on text content
 * @param language The language code detected by Whisper
 * @param textSample A sample of the transcribed text
 * @returns The validated or corrected language code
 */
export function validateLanguageDetection(language: string, textSample: string): string {
  // If Hebrew is detected in the text but language is not set to Hebrew
  if (detectHebrewText(textSample) && language !== "he") {
    console.log("Detected Hebrew text but language was set to:", language);
    return "he";
  }
  
  // Check for other RTL languages
  if (detectRTLText(textSample)) {
    console.log("Detected RTL text");
    const rtlLanguages = ["ar", "he", "fa", "ur"];
    if (!rtlLanguages.includes(language)) {
      // Default to Arabic if we detect RTL but language isn't set to an RTL language
      console.log("Detected RTL text but language was set to:", language);
      return "ar";
    }
  }
  
  return language;
}

/**
 * Detects if text contains Hebrew characters
 * @param text Text to check for Hebrew characters
 * @returns True if Hebrew characters are found
 */
export function detectHebrewText(text: string): boolean {
  // Hebrew Unicode range: 0x0590-0x05FF
  const hebrewRegex = /[\u0590-\u05FF]/;
  return hebrewRegex.test(text);
}

/**
 * Detects if text contains right-to-left script characters
 * @param text Text to check for RTL characters
 * @returns True if RTL characters are found
 */
export function detectRTLText(text: string): boolean {
  // This regex includes ranges for Hebrew, Arabic, Syriac, Thaana, etc.
  const rtlRegex = /[\u0591-\u07FF\u08A0-\u08FF\u200F\u202B\u202E\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
}
