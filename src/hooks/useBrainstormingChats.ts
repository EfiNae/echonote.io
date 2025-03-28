
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  fetchBrainstormingChats, 
  createBrainstormingChat, 
  updateBrainstormingChat, 
  deleteBrainstormingChat,
  BrainstormingChat
} from '@/services/brainstormingService';

export const useBrainstormingChats = () => {
  const queryClient = useQueryClient();

  const { data: chats = [], isLoading, error } = useQuery({
    queryKey: ['brainstorming-chats'],
    queryFn: fetchBrainstormingChats,
  });

  const createChatMutation = useMutation({
    mutationFn: createBrainstormingChat,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'New brainstorming chat created.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to create brainstorming chat.',
        variant: 'destructive',
      });
      console.error('Error creating brainstorming chat:', error);
    },
  });

  const updateChat = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<BrainstormingChat, 'id' | 'created_at'>> }) => 
      updateBrainstormingChat(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'Brainstorming chat updated.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update brainstorming chat.',
        variant: 'destructive',
      });
      console.error('Error updating brainstorming chat:', error);
    },
  });

  const deleteChat = useMutation({
    mutationFn: deleteBrainstormingChat,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'Brainstorming chat deleted.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to delete brainstorming chat.',
        variant: 'destructive',
      });
      console.error('Error deleting brainstorming chat:', error);
    },
  });

  return {
    chats,
    isLoading,
    error,
    createChat: async (title: string) => {
      const result = await createChatMutation.mutateAsync(title);
      return result;
    },
    isCreating: createChatMutation.isPending,
    updateChat: updateChat.mutate,
    isUpdating: updateChat.isPending,
    deleteChat: deleteChat.mutate,
    isDeleting: deleteChat.isPending,
  };
};
