
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const createNote = async (
  profile: UserProfile,
  content: string,
  summary: string,
  language?: string,
  isRTL: boolean = false
) => {
  console.log(`Creating note with content length ${content.length}, summary length ${summary.length}`);
  console.log(`Language: ${language || 'not specified'}, RTL: ${isRTL}`);

  const { data, error } = await supabase
    .from('notes')
    .insert([
      {
        title: `Meeting Note ${new Date().toLocaleString()}`,
        content: content,
        summary: summary,
        type: 'audio',
        user_id: profile.id,
        language: language || null,
        is_rtl: isRTL
      }
    ])
    .select('id');

  if (error) {
    console.error('Error creating note:', error);
    throw error;
  }

  console.log('Note created successfully with ID:', data?.[0]?.id);
  return data?.[0]?.id;
};
