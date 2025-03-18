
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Note } from '@/types/notes';

export const useNotes = (selectedGroup: string) => {
  return useQuery({
    queryKey: ['notes', selectedGroup],
    queryFn: async () => {
      let query = supabase
        .from('notes')
        .select('id, title, created_at, summary, pinned, content, type, file_path, file_type, language, is_rtl')
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching notes:', error);
        throw error;
      }
      
      console.log('Fetched notes:', data);
      return data as Note[];
    },
  });
};
