
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  fetchBrainstormingChats, 
  createBrainstormingChat, 
  updateBrainstormingChat, 
  deleteBrainstormingChat,
  archiveBrainstormingChat,
  addNotesToBrainstormingChat,
  fetchChatNotes,
  BrainstormingChat
} from '@/services/brainstormingService';
import { Note } from '@/types/notes';

export const useBrainstormingChats = () => {
  const queryClient = useQueryClient();

  const { data: chats = [], isLoading, error } = useQuery({
    queryKey: ['brainstorming-chats'],
    queryFn: fetchBrainstormingChats,
  });

  const createChatMutation = useMutation({
    mutationFn: ({ title = 'Untitled', projectId = null }: { title?: string, projectId?: string | null }) => 
      createBrainstormingChat(title, projectId),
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

  const updateChatMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<BrainstormingChat, 'id' | 'created_at'>> }) => 
      updateBrainstormingChat(id, updates),
    onSuccess: () => {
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

  const deleteChatMutation = useMutation({
    mutationFn: deleteBrainstormingChat,
    onSuccess: () => {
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
    },
  });

  const archiveChatMutation = useMutation({
    mutationFn: archiveBrainstormingChat,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'Chat archived successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to archive chat.',
        variant: 'destructive',
      });
      console.error('Error archiving chat:', error);
    },
  });

  const addNotesMutation = useMutation({
    mutationFn: ({ chatId, noteIds }: { chatId: string; noteIds: string[] }) =>
      addNotesToBrainstormingChat(chatId, noteIds),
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
    },
  });

  const fetchNotesForChat = async (noteIds: string[]): Promise<Note[]> => {
    if (!noteIds || noteIds.length === 0) return [];
    return await fetchChatNotes(noteIds);
  };

  return {
    chats,
    isLoading,
    error,
    createChat: createChatMutation.mutateAsync,
    isCreating: createChatMutation.isPending,
    updateChat: updateChatMutation.mutate,
    isUpdating: updateChatMutation.isPending,
    deleteChat: deleteChatMutation.mutateAsync, // Changed to mutateAsync to handle post-deletion state
    isDeleting: deleteChatMutation.isPending,
    archiveChat: archiveChatMutation.mutateAsync,
    isArchiving: archiveChatMutation.isPending,
    addNotesToChat: addNotesMutation.mutateAsync,
    isAddingNotes: addNotesMutation.isPending,
    fetchNotesForChat,
  };
};
