
/**
 * Text formatting utilities
 */

// Re-export all utilities from their respective files
export { isRTL } from './rtlDetection';
export { formatTranscript } from './transcriptFormatting';
export { formatSummary } from './summaryFormatting';

/**
 * Format a date string to a localized date format
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString();
}
