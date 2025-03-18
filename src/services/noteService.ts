
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const createNote = async (
  profile: UserProfile,
  transcription: string,
  summary: string,
  fileType: string,
  language?: string,
  isRTL: boolean = false
): Promise<void> => {
  console.log('Creating note', {
    userId: profile.id,
    fileType,
    transcriptionLength: transcription.length,
    summaryLength: summary.length,
    language: language || 'unknown',
    isRTL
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
