
/**
 * Title formatting utilities
 */

/**
 * Cleans title text by removing markdown formatting and prefixes
 * @param titleText The raw title text
 * @returns A clean plain text title
 */
export function cleanTitleText(titleText: string): string {
  if (!titleText) {
    return '';
  }
  
  // Remove any markdown formatting (**, ##, etc.)
  let cleanedTitle = titleText.replace(/(\*\*|\*|__|_|##|#)/g, '');
  
  // Remove any "Title:" prefix if present
  cleanedTitle = cleanedTitle.replace(/^Title:\s*/i, '');
  
  // Trim any extra whitespace
  cleanedTitle = cleanedTitle.trim();
  
  // If the title is empty after cleaning, provide a default
  if (!cleanedTitle) {
    cleanedTitle = `Meeting Note ${new Date().toLocaleString()}`;
  }
  
  return cleanedTitle;
}
