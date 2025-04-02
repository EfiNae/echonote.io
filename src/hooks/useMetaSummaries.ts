
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchMetaSummaries, deleteMetaSummary, createMetaSummary } from '@/services/metaSummaryService';
import { MetaSummary } from '@/types/meta-summary';
import { toast } from '@/hooks/use-toast';

export const useMetaSummaries = () => {
  const queryClient = useQueryClient();
  
  const { data: metaSummaries, isLoading, error } = useQuery({
    queryKey: ['metaSummaries'],
    queryFn: fetchMetaSummaries,
  });
  
  const createMetaSummaryMutation = useMutation({
    mutationFn: ({ 
      title, 
      content, 
      summariesIncluded 
    }: { 
      title: string; 
      content: string; 
      summariesIncluded: string[] 
    }) => {
      return createMetaSummary(title, content, summariesIncluded);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['metaSummaries'] });
      toast({
        title: 'Meta summary created',
        description: 'Your meta summary has been created successfully',
      });
    }
  });
  
  const deleteMetaSummaryMutation = useMutation({
    mutationFn: (id: string) => {
      return deleteMetaSummary(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['metaSummaries'] });
      toast({
        title: 'Meta summary deleted',
        description: 'Your meta summary has been deleted',
      });
    }
  });
  
  return {
    metaSummaries,
    isLoading,
    error,
    createMetaSummary: createMetaSummaryMutation.mutate,
    isCreating: createMetaSummaryMutation.isPending,
    deleteMetaSummary: deleteMetaSummaryMutation.mutate,
    isDeleting: deleteMetaSummaryMutation.isPending,
  };
};
