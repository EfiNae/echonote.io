
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Note } from '@/types/notes';

export const useNotes = (selectedGroup: string) => {
  return useQuery({
    queryKey: ['notes', selectedGroup],
    queryFn: async () => {
      let query = supabase
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return data as Note[];
    },
  });
};
