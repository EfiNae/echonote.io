
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const createNote = async (
  profile: UserProfile,
  transcription: string,
  summary: string,
  fileType: string,
  language?: string  // Make language parameter optional
): Promise<void> => {
  console.log('Creating note', {
    userId: profile.id,
    fileType,
    transcriptionLength: transcription.length,
    summaryLength: summary.length,
    language: language || 'not specified'
  });

  try {
    const { error } = await supabase
      .from('notes')
      .insert({
        title: `Meeting Note ${new Date().toLocaleString()}`,
        content: transcription,
        summary: summary,
        type: 'audio' as const,
        user_id: profile.id,
        file_type: fileType,
        language: language  // Add the language field if provided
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
    content?: string;
    summary?: string;
  }
): Promise<void> => {
  console.log('Updating note', { noteId, updates });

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
