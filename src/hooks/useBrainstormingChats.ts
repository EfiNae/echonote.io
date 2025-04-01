
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  fetchBrainstormingChats, 
  createBrainstormingChat, 
  updateBrainstormingChat, 
  deleteBrainstormingChat,
  addNotesToBrainstormingChat,
  removeNoteFromChat,
  fetchChatNotes,
  moveToProject,
  BrainstormingChat,
  CreateChatParams
} from '@/services/brainstormingService';
import { Note } from '@/types/notes';

export const useBrainstormingChats = () => {
  const queryClient = useQueryClient();

  const { data: chats = [], isLoading, error } = useQuery({
    queryKey: ['brainstorming-chats'],
    queryFn: fetchBrainstormingChats,
  });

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
    onSuccess: (_, variables) => {
      // Optimistically update the cache
      queryClient.setQueryData(['brainstorming-chats'], (oldData: BrainstormingChat[] = []) => {
        return oldData.map(chat => 
          chat.id === variables.chatId ? { ...chat, project_id: variables.projectId } : chat
        );
      });
      
      // Still invalidate to ensure we get the latest data
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      
      toast({
        title: 'Success',
        description: 'Chat moved successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to move chat.',
        variant: 'destructive',
      });
      console.error('Error moving chat:', error);
    },
    // Add retry and timeout options
    retry: 1,
    meta: {
      onSettled: () => {
        // Make sure UI is responsive even if something fails
        queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      }
    }
  });

  const deleteChatMutation = useMutation({
    mutationFn: deleteBrainstormingChat,
    onSuccess: (_, deletedChatId) => {
      // Optimistically update the cache by filtering out the deleted chat
      queryClient.setQueryData(['brainstorming-chats'], (oldData: BrainstormingChat[] = []) => {
        return oldData.filter(chat => chat.id !== deletedChatId);
      });
      
      // Still invalidate to ensure we get the latest data
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      
      toast({
        title: 'Success',
        description: 'Chat deleted successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to delete chat.',
        variant: 'destructive',
      });
      console.error('Error deleting chat:', error);
      // Ensure UI responsiveness by invalidating even on error
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    },
  });

  const addNotesMutation = useMutation({
    mutationFn: addNotesToBrainstormingChat,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'Notes attached successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to attach notes.',
        variant: 'destructive',
      });
      console.error('Error attaching notes:', error);
      // Ensure UI returns to responsive state
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    },
  });

  const removeNoteMutation = useMutation({
    mutationFn: ({ chatId, noteId }: { chatId: string; noteId: string }) =>
      removeNoteFromChat(chatId, noteId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      // Toast is handled in the component
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to remove note.',
        variant: 'destructive',
      });
      console.error('Error removing note:', error);
      // Ensure UI returns to responsive state
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
    },
  });

  const fetchNotesForChat = async (chatId: string): Promise<Note[]> => {
    try {
      return await fetchChatNotes(chatId);
    } catch (error) {
      console.error('Error fetching notes for chat:', error);
      // Return empty array instead of throwing to prevent UI from breaking
      return [];
    }
  };

  return {
    chats,
    isLoading,
    error,
    createChat: createChatMutation.mutateAsync,
    isCreating: createChatMutation.isPending,
    updateChat: updateChatMutation.mutate,
    isUpdating: updateChatMutation.isPending,
    moveToProject: moveToChatProjectMutation.mutate,
    isMoving: moveToChatProjectMutation.isPending,
    deleteChat: deleteChatMutation.mutateAsync,
    isDeleting: deleteChatMutation.isPending,
    addNotesToChat: addNotesMutation.mutateAsync,
    isAddingNotes: addNotesMutation.isPending,
    removeNoteFromChat: async (chatId: string, noteId: string) => {
      await removeNoteMutation.mutateAsync({ chatId, noteId });
    },
    isRemovingNote: removeNoteMutation.isPending,
    fetchNotesForChat,
  };
};
