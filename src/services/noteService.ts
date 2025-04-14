
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const createNote = async (
  profile: UserProfile,
  transcription: string,
  summary: string,
  fileType: string,
  language: string = 'en',
  isRTL: boolean = false,
  title?: string // Added optional title parameter
): Promise<void> => {
  console.log('Creating note', {
    userId: profile.id,
    fileType,
    transcriptionLength: transcription.length,
    summaryLength: summary.length,
    language,
    isRTL,
    hasCustomTitle: !!title
  });

  try {
    // Clean the title before saving - remove markdown, "Title:" prefix, etc.
    const noteTitle = title ? cleanTitleText(title) : `Meeting Note ${new Date().toLocaleString()}`;

    const { error } = await supabase
      .from('notes')
      .insert({
        title: noteTitle,
        content: transcription,
        summary: summary,
        type: 'audio' as const,
        user_id: profile.id,
        file_type: fileType,
        language: language,
        is_rtl: isRTL
      });

    if (error) {
      console.error('Error creating note:', error);
      throw error;
    }

    console.log('Note created successfully');
  } catch (error) {
    console.error('Error in createNote:', error);
    throw error;
  }
};

export const updateNote = async (
  noteId: string,
  updates: {
    title?: string;
    summary?: string;
    content?: string;
    pinned?: boolean;
    is_rtl?: boolean; 
    language?: string;
  }
): Promise<void> => {
  console.log('Updating note', { noteId, updates });
  
  // If title is being updated, clean it first
  if (updates.title) {
    updates.title = cleanTitleText(updates.title);
  }

  try {
    const { error } = await supabase
      .from('notes')
      .update(updates)
      .eq('id', noteId);

    if (error) {
      console.error('Error updating note:', error);
      throw error;
    }

    console.log('Note updated successfully');
  } catch (error) {
    console.error('Error in updateNote:', error);
    throw error;
  }
};

/**
 * Cleans title text by removing markdown formatting and prefixes
 * @param titleText The raw title text
 * @returns A clean plain text title
 */
function cleanTitleText(titleText: string): string {
  if (!titleText) {
    return `Meeting Note ${new Date().toLocaleString()}`;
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
