
/**
 * Core utilities for processing summaries before formatting
 */

/**
 * Processes markdown headers (# Heading1, ## Heading2, etc.) in summary text
 * @param summary The summary text to process
 * @returns Processed summary with HTML heading tags
 */
export const processMarkdownHeaders = (summary: string): string => {
  return summary.replace(/^(#+)\s+(.*?)$/gm, (match, hashes, content) => {
    const level = hashes.length;
    const className = level === 1 ? 'text-xl font-bold mb-3 mt-5' : 
                     level === 2 ? 'text-lg font-semibold mb-2 mt-4' : 
                     'text-base font-medium mb-2 mt-3';
    
    return `<h${level} class="${className}">${content}</h${level}>`;
  });
};

/**
 * Checks if summary appears to be truncated or incomplete
 * @param summary The summary text to check
 * @returns Boolean indicating if summary appears truncated
 */
export const isSummaryTruncated = (summary: string): boolean => {
  // Check for HTML formatting (likely an edited summary)
  const hasHtmlFormatting = /<\/?[^>]+(>|$)/g.test(summary);
  if (hasHtmlFormatting) {
    // If there's HTML formatting, the summary was likely edited and should be considered complete
    return false;
  }
  
  // Common punctuation marks in both English and Hebrew
  const hebrewPunctuation = ['׃', '־', '׀', '.', '!', '?', ':', ';'];
  const endsWithProperPunctuation = hebrewPunctuation.some(punct => summary.endsWith(punct));
  
  // Detect if the summary ends with a Markdown header (which is common and valid)
  const endsWithHeader = /\*\*[\w\s\u0590-\u05FF]+\*\*\s*$/.test(summary);
  
  // Check for explicit indicators of incompleteness
  const explicitly_marked_incomplete = summary.endsWith('...') || 
                                      summary.includes('[תקציר לא הושלם בהצלחה') ||
                                      summary.includes('incomplete summary');
  
  // For longer summaries, check if they end abruptly without punctuation or headers
  const abrupt_ending = !endsWithProperPunctuation && 
                       !endsWithHeader && 
                       summary.length > 100;
  
  return explicitly_marked_incomplete || abrupt_ending;
};

/**
 * Creates sections from a summary text by parsing headings and content
 * @param processedSummary Summary text with processed markdown headers
 * @returns Array of sections with titles and bullet points
 */
export const extractSections = (processedSummary: string) => {
  const sections = [];
  let currentSection = { title: '', items: [] as string[] };
  
  // Split by lines and process each line
  processedSummary.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    
    // Skip empty lines
    if (!trimmedLine) return;
    
    // Check if the line is a heading (from the already processed HTML)
    if (trimmedLine.startsWith('<h')) {
      // If we already have content in the current section, push it and start a new one
      if (currentSection.items.length > 0 || currentSection.title) {
        sections.push({...currentSection});
      }
      
      // Extract the title from the HTML heading
      const titleMatch = trimmedLine.match(/>([^<]+)</);
      // Set the new section title
      currentSection = {
        title: titleMatch ? titleMatch[1] : trimmedLine,
        items: []
      };
    }
    // Check if the line is a section header (not a bullet point or HTML heading)
    else if (!trimmedLine.match(/^[-•*]\s|^\d+\.\s|^<h\d/) && 
            !trimmedLine.match(/^[#]+\s/) && 
            trimmedLine.length > 3) {
      
      // If we already have content in the current section, push it and start a new one
      if (currentSection.items.length > 0 || currentSection.title) {
        sections.push({...currentSection});
      }
      
      // Set the new section title
      currentSection = {
        title: trimmedLine.replace(/[:：]$/, ''), // Remove trailing colon
        items: []
      };
    }
    // Process bullet points
    else if (trimmedLine.match(/^[-•*]\s|^\d+\.\s/)) {
      // Clean up the bullet point format
      const cleanedItem = trimmedLine
        .replace(/^[-•*]\s+/, '') // Remove bullet character and space
        .replace(/^\d+\.\s+/, ''); // Remove number and period and space
      
      if (cleanedItem) {
        currentSection.items.push(cleanedItem);
      }
    }
    // If no header yet, treat as item without a header
    else if (!currentSection.title && trimmedLine) {
      currentSection.items.push(trimmedLine);
    }
  });
  
  // Add the last section if it has content
  if (currentSection.items.length > 0 || currentSection.title) {
    sections.push(currentSection);
  }
  
  return sections;
};

/**
 * Section interface for type safety
 */
export interface Section {
  title: string;
  items: string[];
}
