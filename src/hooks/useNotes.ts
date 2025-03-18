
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

      if (selectedGroup && selectedGroup !== 'all') {
        // If a specific group is selected, filter notes by that group
        const { data: notesInGroup, error: groupError } = await supabase
          .from('notes_to_groups')
          .select('note_id')
          .eq('group_id', selectedGroup);

        if (groupError) {
          console.error('Error fetching notes by group:', groupError);
          throw groupError;
        }

        if (notesInGroup && notesInGroup.length > 0) {
          const noteIds = notesInGroup.map(item => item.note_id);
          query = query.in('id', noteIds);
        } else {
          // No notes in this group
          return [];
        }
      }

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
