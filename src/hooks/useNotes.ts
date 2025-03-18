
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Note } from '@/types/notes';

export const useNotes = (selectedGroup: string) => {
  return useQuery({
    queryKey: ['notes', selectedGroup],
    queryFn: async () => {
      try {
        let query = supabase
          .from('notes')
          .select('*')
          .order('created_at', { ascending: false });

        const { data, error } = await query;

        if (error) {
          console.error('Error fetching notes:', error);
          throw new Error(error.message);
        }
        
        console.log('Fetched notes:', data);
        return (data || []) as Note[];
      } catch (error) {
        console.error('Error in useNotes query:', error);
        throw error;
      }
    },
  });
};
