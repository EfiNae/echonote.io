
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import type { UserProfile } from '@/types/notes';

export const useProfile = () => {
  const navigate = useNavigate();

  return useQuery<UserProfile>({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
        return null;
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, user_type, first_name, last_name, field, topics, ai_preferences, user_context')
        .eq('id', session.user.id)
        .maybeSingle();

      if (error) throw error;
      return profile as UserProfile;
    },
  });
};
