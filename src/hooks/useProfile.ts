
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getCurrentProfile } from '@/services/profileService';
import type { UserProfile } from '@/types/notes';

export const useProfile = () => {
  const navigate = useNavigate();

  return useQuery<UserProfile>({
    queryKey: ['profile'],
    queryFn: async () => {
      const profile = await getCurrentProfile();
      if (!profile) {
        navigate('/auth');
        return null;
      }
      return profile;
    },
  });
};
