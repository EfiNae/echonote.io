
/**
 * Utilities for detecting Right-to-Left text content
 */

/**
 * Detects if text contains RTL characters (Hebrew, Arabic, etc.)
 * @param text The text to analyze
 * @returns Boolean indicating if RTL characters were detected
 */
export const isRTL = (text: string): boolean => {
  if (!text) return false;
  
  // Enhanced regex for RTL languages (Hebrew, Arabic, etc.)
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  
  // Count the number of RTL characters
  const rtlCharCount = (text.match(rtlRegex) || []).length;
  
  // Even a single Hebrew character should trigger RTL mode
  // This is a much more aggressive approach to ensure Hebrew content is properly displayed
  return rtlCharCount > 0;
};

/**
 * Detects if text specifically contains Hebrew characters
 * @param text The text to analyze
 * @returns Boolean indicating if Hebrew characters were detected
 */
export const isHebrew = (text: string): boolean => {
  if (!text) return false;
  
  // Specific Hebrew regex
  const hebrewRegex = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
  
  return hebrewRegex.test(text);
};
