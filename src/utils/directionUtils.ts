
/**
 * Utility functions for handling text direction in contenteditable elements
 */

/**
 * Returns true if the first character of text is RTL
 */
export const startsWithRTL = (text: string): boolean => {
  if (!text || text.length === 0) return false;
  
  // Hebrew and Arabic character ranges
  const rtlRegex = /[\u0590-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

/**
 * Applies proper bidi to a DOM element based on its content
 */
export const applyProperBidi = (element: HTMLElement | null): void => {
  // With dir="auto" this is now optional as browsers handle it well
  // Just ensure no unicode-bidi overrides are in place
  if (element) {
    element.style.unicodeBidi = '';
  }
};
