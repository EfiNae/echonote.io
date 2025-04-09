
import { useQuery } from '@tanstack/react-query';
import { fetchBrainstormingChats } from '@/services/brainstormingService';

export const useChatsQuery = () => {
  const { data: chats = [], isLoading, error } = useQuery({
    queryKey: ['brainstorming-chats'],
    queryFn: fetchBrainstormingChats,
  });

  return {
    chats,
    isLoading,
    error
  };
};
