
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Note } from '@/types/notes';

export const useNotes = (selectedGroup: string) => {
  return useQuery<Note[], Error>({
    queryKey: ['notes', selectedGroup],
    queryFn: async (): Promise<Note[]> => {
      let query = supabase
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false });

      // If a specific group is selected (not 'all'), filter by group
      if (selectedGroup !== 'all') {
        query = query.eq('group_id', selectedGroup);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching notes:', error);
        throw new Error(error.message);
      }
      
      console.log('Fetched notes:', data);
      return (data as Note[]) || [];
    },
  });
};
