
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Group } from '@/types/notes';

export const useGroups = () => {
  return useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('note_groups')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Group[];
    },
  });
};
