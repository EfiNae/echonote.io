
import { isRTL } from '@/utils/textFormatting';
import { Note } from '@/types/notes';

/**
 * Determines if a note should be displayed in RTL mode
 */
export function shouldUseRTL(note: Note | null): boolean {
  if (!note) return false;
  
  const summaryHasRTL = isRTL(note.summary || '');
  const titleHasRTL = isRTL(note.title || '');
  return summaryHasRTL || titleHasRTL || Boolean(note.is_rtl);
}
