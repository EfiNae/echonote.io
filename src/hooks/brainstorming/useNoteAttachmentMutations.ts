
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
    // Fixed here: passing the correct parameters to the removeNoteFromChat function
    mutationFn: ({ chatId, noteId }: { chatId: string; noteId: string }) => {
      console.log(`Attempting to remove note ${noteId} from chat ${chatId}`);
      return removeNoteFromChat(chatId, noteId);
    },
    onMutate: ({ chatId, noteId }) => {
      console.log(`Optimistically removing note ${noteId} from chat ${chatId}`);
      // Save previous chat state
      const previousChats = queryClient.getQueryData(['brainstorming-chats']);
      
      // Return context for potential rollback
      return { previousChats };
    },
    onSuccess: () => {
      console.log('Note successfully removed from chat');
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'Note removed successfully.',
      });
    },
    onError: (error, variables, context) => {
      console.error('Error removing note from chat:', error);
      // Rollback to previous chats state on error
      if (context?.previousChats) {
        queryClient.setQueryData(['brainstorming-chats'], context.previousChats);
      }
      
      toast({
        title: 'Error',
        description: 'Failed to remove note. Please try again.',
        variant: 'destructive',
      });
    },
    onSettled: () => {
      // Ensure UI returns to responsive state
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    }
  });

  return {
    addNotesToChat: addNotesMutation.mutateAsync,
    isAddingNotes: addNotesMutation.isPending,
    removeNoteFromChat: removeNoteMutation.mutateAsync,
    isRemovingNote: removeNoteMutation.isPending,
  };
};
