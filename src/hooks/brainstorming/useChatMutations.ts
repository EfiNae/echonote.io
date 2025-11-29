
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import {
  createBrainstormingChat,
  updateBrainstormingChat,
  deleteBrainstormingChat,
  moveToProject,
  updateChatPersona,
  BrainstormingChat,
  CreateChatParams
} from '@/services/brainstormingService';

export const useChatMutations = () => {
  const queryClient = useQueryClient();

  const createChatMutation = useMutation({
    mutationFn: createBrainstormingChat,
    onSuccess: (newChat) => {
      // Optimistically update the cache with the new chat
      queryClient.setQueryData(['brainstorming-chats'], (oldData: BrainstormingChat[] = []) => {
        return [...oldData, newChat];
      });
      
      // Still invalidate to ensure we get the latest data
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

  const updateChatMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<BrainstormingChat, 'id' | 'created_at'>> }) => 
      updateBrainstormingChat(id, updates),
    onSuccess: (_, variables) => {
      // Optimistically update the cache
      queryClient.setQueryData(['brainstorming-chats'], (oldData: BrainstormingChat[] = []) => {
        return oldData.map(chat => 
          chat.id === variables.id ? { ...chat, ...variables.updates } : chat
        );
      });
      
      // Still invalidate to ensure we get the latest data
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      
      toast({
        title: 'Success',
        description: 'Chat updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update chat.',
        variant: 'destructive',
      });
      console.error('Error updating chat:', error);
    },
  });

  const moveToChatProjectMutation = useMutation({
    mutationFn: ({ chatId, projectId }: { chatId: string; projectId: string | null }) =>
      moveToProject(chatId, projectId),
    onMutate: ({ chatId, projectId }) => {
      // Save previous chats state
      const previousChats = queryClient.getQueryData(['brainstorming-chats']);
      
      // Optimistically update the cache
      queryClient.setQueryData(['brainstorming-chats'], (oldData: BrainstormingChat[] = []) => {
        return oldData.map(chat => 
          chat.id === chatId ? { ...chat, project_id: projectId } : chat
        );
      });
      
      return { previousChats };
    },
    onSuccess: (_, variables) => {
      toast({
        title: 'Success',
        description: 'Chat moved successfully.',
      });
    },
    onError: (error, variables, context) => {
      // Rollback to previous chats state on error
      if (context?.previousChats) {
        queryClient.setQueryData(['brainstorming-chats'], context.previousChats);
      }
      
      toast({
        title: 'Error',
        description: 'Failed to move chat. Please try again.',
        variant: 'destructive',
      });
      console.error('Error moving chat:', error);
    },
    onSettled: () => {
      // Always refresh the data after mutation settles (success or error)
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    },
    retry: 1
  });

  const deleteChatMutation = useMutation({
    mutationFn: deleteBrainstormingChat,
    onMutate: (deletedChatId) => {
      // Save previous chats state
      const previousChats = queryClient.getQueryData(['brainstorming-chats']);

      // Optimistically update the cache by filtering out the deleted chat
      queryClient.setQueryData(['brainstorming-chats'], (oldData: BrainstormingChat[] = []) => {
        return oldData.filter(chat => chat.id !== deletedChatId);
      });

      return { previousChats };
    },
    onSuccess: (_, deletedChatId) => {
      toast({
        title: 'Success',
        description: 'Chat deleted successfully.',
      });
    },
    onError: (error, deletedChatId, context) => {
      // Rollback to previous chats state on error
      if (context?.previousChats) {
        queryClient.setQueryData(['brainstorming-chats'], context.previousChats);
      }

      toast({
        title: 'Error',
        description: 'Failed to delete chat. Please try again.',
        variant: 'destructive',
      });
      console.error('Error deleting chat:', error);
    },
    onSettled: () => {
      // Always refresh the data after mutation settles (success or error)
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    }
  });

  const updateChatPersonaMutation = useMutation({
    mutationFn: ({ chatId, personaId }: { chatId: string; personaId: string }) =>
      updateChatPersona(chatId, personaId),
    onMutate: ({ chatId, personaId }) => {
      // Save previous chats state
      const previousChats = queryClient.getQueryData(['brainstorming-chats']);

      // Optimistically update the cache
      queryClient.setQueryData(['brainstorming-chats'], (oldData: BrainstormingChat[] = []) => {
        return oldData.map(chat =>
          chat.id === chatId ? { ...chat, persona_id: personaId } : chat
        );
      });

      return { previousChats };
    },
    onError: (error, variables, context) => {
      // Rollback to previous chats state on error
      if (context?.previousChats) {
        queryClient.setQueryData(['brainstorming-chats'], context.previousChats);
      }

      console.error('Error updating chat persona:', error);
      // Silently fail - don't show toast for persona changes
    },
    onSettled: () => {
      // Always refresh the data after mutation settles (success or error)
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    }
  });

  return {
    createChat: createChatMutation.mutateAsync,
    isCreating: createChatMutation.isPending,
    updateChat: updateChatMutation.mutate,
    isUpdating: updateChatMutation.isPending,
    moveToProject: moveToChatProjectMutation.mutate,
    isMoving: moveToChatProjectMutation.isPending,
    deleteChat: deleteChatMutation.mutateAsync,
    isDeleting: deleteChatMutation.isPending,
    updateChatPersona: updateChatPersonaMutation.mutate,
    isUpdatingPersona: updateChatPersonaMutation.isPending,
  };
};
