
/**
 * Utilities for formatting summaries with consistent professional styling
 */

import { isRTL } from './rtlDetection';
import { 
  formatRTLBulletPoint, 
  formatRTLSectionTitle, 
  wrapWithRTLContainer, 
  generateRTLSectionHtml 
} from './rtlFormatting';

import {
  formatLTRBulletPoint,
  formatLTRSectionTitle,
  wrapWithLTRContainer,
  generateLTRSectionHtml
} from './ltrFormatting';

import {
  processMarkdownHeaders,
  isSummaryTruncated,
  extractSections,
  type Section
} from './summaryProcessing';

/**
 * Determines if RTL mode should be enforced based on content and metadata
 * @param summary The summary text to analyze
 * @param noteIsRTL Flag indicating if the note is marked as RTL
 * @returns Boolean indicating if RTL mode should be forced
 */
const shouldUseRTLMode = (summary: string, noteIsRTL: boolean): boolean => {
  // Force RTL mode if we detect Hebrew characters, regardless of the passed parameter
  const summaryHasRTL = isRTL(summary);
  const forcedRTL = summaryHasRTL || noteIsRTL;
  
  if (summaryHasRTL && !noteIsRTL) {
    console.log('FORCING RTL MODE based on content detection');
  }
  
  return forcedRTL;
};

/**
 * Check if content already has HTML formatting
 * @param summary The summary text to check
 * @returns Boolean indicating if content is already formatted HTML
 */
const isAlreadyFormattedHtml = (summary: string): boolean => {
  // Simple check for HTML content - if it contains specific HTML tags
  return /<(b|strong|i|em|ul|li|h[1-6]|div|span|p)[^>]*>/i.test(summary);
};

/**
 * Format summary with consistent professional styling
 * @param summary The summary text to format
 * @param noteIsRTL Flag to indicate if the text is RTL
 * @returns An object with __html property containing formatted HTML
 */
export const formatSummary = (summary: string, noteIsRTL: boolean) => {
  console.log('Formatting summary with RTL mode:', noteIsRTL, 'for summary starting with:', summary.substring(0, 50));
  
  // Determine if RTL mode should be forced
  const forcedRTL = shouldUseRTLMode(summary, noteIsRTL);
  
  // If the content is already formatted HTML (like from editing), 
  // preserve that formatting instead of processing from scratch
  if (isAlreadyFormattedHtml(summary)) {
    let formattedHtml = summary;
    
    // Ensure it has the proper RTL/LTR container
    if (forcedRTL && !formattedHtml.includes('dir="rtl"')) {
      formattedHtml = wrapWithRTLContainer(formattedHtml);
    } else if (!forcedRTL && !formattedHtml.includes('dir="ltr"')) {
      formattedHtml = wrapWithLTRContainer(formattedHtml);
    }
    
    return { __html: formattedHtml };
  }
  
  // For plain text content, process normally
  
  // Strip out any embedded HTML tags before processing
  // This ensures we don't have HTML within HTML when saving/loading
  const cleanedSummary = summary.replace(/<\/?[^>]+(>|$)/g, "");
  
  // Process markdown headers
  let processedSummary = processMarkdownHeaders(cleanedSummary);

  // Extract sections (headers and their content)
  const sections = extractSections(processedSummary);
  
  // Generate HTML with proper RTL/LTR formatting
  let sectionsHtml = '';
  
  if (forcedRTL) {
    // Use RTL-specific functions for RTL content
    sections.forEach(section => {
      sectionsHtml += generateRTLSectionHtml(section);
    });
    
    // Wrap the content with the proper RTL container
    const htmlContent = wrapWithRTLContainer(sectionsHtml);
    
    return { __html: htmlContent };
  } else {
    // Use LTR functions for LTR content
    sections.forEach(section => {
      sectionsHtml += generateLTRSectionHtml(section);
    });
    
    // Wrap the content with the proper LTR container
    const htmlContent = wrapWithLTRContainer(sectionsHtml);
    
    return { __html: htmlContent };
  }
};
