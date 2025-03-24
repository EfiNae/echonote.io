
/**
 * Utility functions for handling text direction in contenteditable elements
 */

/**
 * Returns true if the first character of text is RTL
 */
export const startsWithRTL = (text: string): boolean => {
  if (!text || text.length === 0) return false;
  
  // Get the first actual character
  const firstChar = text.trim()[0];
  if (!firstChar) return false;
  
  // Hebrew and Arabic character ranges
  const rtlRegex = /[\u0590-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(firstChar);
};

/**
 * Determines if text needs bidi isolation based on mixed content
 */
export const needsBidiIsolation = (text: string): boolean => {
  if (!text || text.length < 2) return false;
  
  // Hebrew and Arabic character ranges
  const rtlRegex = /[\u0590-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  // Latin characters
  const ltrRegex = /[A-Za-z]/;
  
  return rtlRegex.test(text) && ltrRegex.test(text);
};

/**
 * Applies proper bidi isolation to a DOM element based on its content
 * Used for dynamic adjustments when needed
 */
export const applyProperBidi = (element: HTMLElement | null): void => {
  if (!element) return;
  
  const content = element.textContent || '';
  
  if (needsBidiIsolation(content)) {
    element.style.unicodeBidi = 'isolate';
  } else {
    // Let the browser handle direction based on content and dir attribute
    element.style.unicodeBidi = '';
  }
};
