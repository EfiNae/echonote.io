
/**
 * Text formatting utilities
 */

// Re-export all utilities from their respective files
export { isRTL, isHebrew, rtlPercentage } from './rtlDetection';
export { formatTranscript } from './transcriptFormatting';
export { formatSummary } from './summaryFormatting';

/**
 * Utilities for detecting Right-to-Left text content and multilingual support
 */

/**
 * Checks if a string contains Hebrew text
 * @param text Text to check
 * @returns Boolean indicating if Hebrew was detected
 */
export const containsHebrew = (text: string): boolean => {
  if (!text) return false;
  const hebrewRegex = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
  return hebrewRegex.test(text);
};

/**
 * Checks if a string contains Arabic text
 * @param text Text to check
 * @returns Boolean indicating if Arabic was detected
 */
export const containsArabic = (text: string): boolean => {
  if (!text) return false;
  const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  return arabicRegex.test(text);
};

/**
 * Gets the main language of the text (simple heuristic)
 * @param text Text to analyze
 * @returns Language code ('he' for Hebrew, 'ar' for Arabic, 'en' for English/Latin, 'unknown' otherwise)
 */
export const getMainLanguage = (text: string): 'he' | 'ar' | 'en' | 'unknown' => {
  if (!text) return 'unknown';
  
  if (containsHebrew(text)) return 'he';
  if (containsArabic(text)) return 'ar';
  
  // Check if text is mostly Latin characters
  const latinRegex = /[a-zA-Z0-9]/g;
  const latinMatches = text.match(latinRegex) || [];
  if (latinMatches.length > text.length * 0.5) return 'en';
  
  return 'unknown';
};
