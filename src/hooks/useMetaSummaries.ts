
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  fetchMetaSummaries,
  createMetaSummary,
  getMetaSummary,
  deleteMetaSummary,
  MetaSummary,
  attachMetaSummaryToChat,
  removeMetaSummaryFromChat,
  fetchChatMetaSummaries
} from '@/services/metaSummaryService';

export const useMetaSummaries = () => {
  const queryClient = useQueryClient();

  const { data: metaSummaries = [], isLoading, error } = useQuery({
    queryKey: ['meta-summaries'],
    queryFn: fetchMetaSummaries,
  });

  const createMetaSummaryMutation = useMutation({
    mutationFn: ({ noteIds, title }: { noteIds: string[], title: string }) => 
      createMetaSummary(noteIds, title),
    onSuccess: (newMetaSummary) => {
      queryClient.setQueryData(['meta-summaries'], (oldData: MetaSummary[] = []) => {
        return [newMetaSummary, ...oldData];
      });
      
      queryClient.invalidateQueries({ queryKey: ['meta-summaries'] });
      
      toast({
        title: 'Success',
        description: 'Meta-summary created successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to create meta-summary: ${error.message}`,
        variant: 'destructive',
      });
      console.error('Error creating meta-summary:', error);
    },
  });

  const deleteMetaSummaryMutation = useMutation({
    mutationFn: deleteMetaSummary,
    onSuccess: (_, metaSummaryId) => {
      queryClient.setQueryData(['meta-summaries'], (oldData: MetaSummary[] = []) => {
        return oldData.filter(ms => ms.id !== metaSummaryId);
      });
      
      queryClient.invalidateQueries({ queryKey: ['meta-summaries'] });
      
      toast({
        title: 'Success',
        description: 'Meta-summary deleted successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to delete meta-summary: ${error.message}`,
        variant: 'destructive',
      });
      console.error('Error deleting meta-summary:', error);
    },
  });

  const attachToChat = useMutation({
    // Update type to accept an object with chatId and metaSummaryId properties
    mutationFn: ({ chatId, metaSummaryId }: { chatId: string, metaSummaryId: string }) =>
      attachMetaSummaryToChat(chatId, metaSummaryId),
    onSuccess: (_, variables) => {
      toast({
        title: 'Success',
        description: 'Meta-summary attached to chat.',
      });
      // Invalidate chat meta summaries for the specific chat
      queryClient.invalidateQueries({ queryKey: ['chat-meta-summaries', variables.chatId] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to attach meta-summary to chat.',
        variant: 'destructive',
      });
      console.error('Error attaching meta-summary to chat:', error);
    },
  });
  
  const removeFromChat = useMutation({
    // Update type to accept an object with chatId and metaSummaryId properties
    mutationFn: ({ chatId, metaSummaryId }: { chatId: string, metaSummaryId: string }) =>
      removeMetaSummaryFromChat(chatId, metaSummaryId),
    onSuccess: (_, variables) => {
      toast({
        title: 'Success',
        description: 'Meta-summary removed from chat.',
      });
      // Invalidate chat meta summaries for the specific chat
      queryClient.invalidateQueries({ queryKey: ['chat-meta-summaries', variables.chatId] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to remove meta-summary from chat.',
        variant: 'destructive',
      });
      console.error('Error removing meta-summary from chat:', error);
    },
  });
  
  const useMetaSummariesForChat = (chatId?: string) => {
    return useQuery({
      queryKey: ['chat-meta-summaries', chatId],
      queryFn: () => chatId ? fetchChatMetaSummaries(chatId) : Promise.resolve([]),
      enabled: !!chatId,
    });
  };

  return {
    metaSummaries,
    isLoading,
    error,
    createMetaSummary: createMetaSummaryMutation.mutateAsync,
    isCreating: createMetaSummaryMutation.isPending,
    deleteMetaSummary: deleteMetaSummaryMutation.mutateAsync,
    isDeleting: deleteMetaSummaryMutation.isPending,
    // Updated these functions to match the expected parameter types
    attachMetaSummaryToChat: (params: { chatId: string, metaSummaryId: string }) => 
      attachToChat.mutateAsync(params),
    isAttaching: attachToChat.isPending,
    removeMetaSummaryFromChat: (params: { chatId: string, metaSummaryId: string }) => 
      removeFromChat.mutateAsync(params),
    isRemoving: removeFromChat.isPending,
    useMetaSummariesForChat,
  };
};
