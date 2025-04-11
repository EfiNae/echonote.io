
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
    mutationFn: ({ chatId, metaSummaryId }: { chatId: string, metaSummaryId: string }) => {
      console.log(`Attaching meta-summary ${metaSummaryId} to chat ${chatId}`);
      return attachMetaSummaryToChat(chatId, metaSummaryId);
    },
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
    mutationFn: ({ chatId, metaSummaryId }: { chatId: string, metaSummaryId: string }) => {
      console.log(`Removing meta-summary ${metaSummaryId} from chat ${chatId}`);
      return removeMetaSummaryFromChat(chatId, metaSummaryId);
    },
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
    // Ensure consistent parameter format
    attachMetaSummaryToChat: attachToChat.mutateAsync,
    isAttaching: attachToChat.isPending,
    removeMetaSummaryFromChat: removeFromChat.mutateAsync,
    isRemoving: removeFromChat.isPending,
    useMetaSummariesForChat,
  };
};
