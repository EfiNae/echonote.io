
import { isRTL } from '@/utils/textFormatting';
import { Note } from '@/types/notes';

/**
 * Determines if a note should be displayed in RTL mode
 * This function is more aggressive with RTL detection to ensure proper Hebrew display
 */
export function shouldUseRTL(note: Note | null): boolean {
  if (!note) return false;
  
  // Always check the content directly first
  const summaryHasRTL = isRTL(note.summary || '');
  const titleHasRTL = isRTL(note.title || '');
  const contentHasRTL = isRTL(note.content || '');
  
  // If the database has this flagged as RTL OR any content has RTL, return true
  return summaryHasRTL || titleHasRTL || contentHasRTL || Boolean(note.is_rtl);
}

/**
 * Enhanced detection for notes with mostly RTL content
 * Checks the actual content directly for more reliable detection
 */
export function hasMostlyRTLContent(text: string): boolean {
  if (!text) return false;
  
  // Count RTL and non-RTL characters
  const rtlChars = (text.match(/[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/g) || []).length;
  const totalChars = text.replace(/\s/g, '').length; // Exclude whitespace
  
  // If more than 20% of the characters are RTL, consider it an RTL text
  return rtlChars > 0 && (rtlChars / totalChars) > 0.2;
}
