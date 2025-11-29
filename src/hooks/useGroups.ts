
import { useQuery } from '@tanstack/react-query';
import { getGroups } from '@/services/groupService';

export const useGroups = () => {
  return useQuery({
    queryKey: ['groups'],
    queryFn: getGroups,
  });
};
