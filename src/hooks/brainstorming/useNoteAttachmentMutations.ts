
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  addNotesToBrainstormingChat,
  removeNoteFromChat,
  BrainstormingChat
} from '@/services/brainstormingService';

export const useNoteAttachmentMutations = () => {
  const queryClient = useQueryClient();

  const addNotesMutation = useMutation({
    mutationFn: addNotesToBrainstormingChat,
    onMutate: ({ chatId, noteIds }) => {
      // Save previous chat state
      const previousChats = queryClient.getQueryData(['brainstorming-chats']);
      
      // Return context for potential rollback
      return { previousChats };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'Notes attached successfully.',
      });
    },
    onError: (error, variables, context) => {
      // Rollback to previous chats state on error
      if (context?.previousChats) {
        queryClient.setQueryData(['brainstorming-chats'], context.previousChats);
      }
      
      toast({
        title: 'Error',
        description: 'Failed to attach notes. Please try again.',
        variant: 'destructive',
      });
      console.error('Error attaching notes:', error);
    },
    onSettled: () => {
      // Ensure UI returns to responsive state
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    },
  });

  const removeNoteMutation = useMutation({
    mutationFn: ({ chatId, noteId }: { chatId: string; noteId: string }) =>
      removeNoteFromChat(chatId, noteId),
    onMutate: ({ chatId, noteId }) => {
      // Save previous chat state
      const previousChats = queryClient.getQueryData(['brainstorming-chats']);
      
      // Return context for potential rollback
      return { previousChats };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      // Toast is handled in the component
    },
    onError: (error, variables, context) => {
      // Rollback to previous chats state on error
      if (context?.previousChats) {
        queryClient.setQueryData(['brainstorming-chats'], context.previousChats);
      }
      
      toast({
        title: 'Error',
        description: 'Failed to remove note. Please try again.',
        variant: 'destructive',
      });
      console.error('Error removing note:', error);
    },
    onSettled: () => {
      // Ensure UI returns to responsive state
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    }
  });

  return {
    addNotesToChat: addNotesMutation.mutateAsync,
    isAddingNotes: addNotesMutation.isPending,
    removeNoteFromChat: async (chatId: string, noteId: string) => {
      await removeNoteMutation.mutateAsync({ chatId, noteId });
    },
    isRemovingNote: removeNoteMutation.isPending,
  };
};
