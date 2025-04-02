
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  fetchMetaSummaries, 
  createMetaSummary, 
  deleteMetaSummary, 
  fetchMetaSummaryById 
} from '@/services/metaSummaryService';
import { CreateMetaSummaryParams } from '@/types/meta-summary';

export const useMetaSummaries = () => {
  const queryClient = useQueryClient();
  
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['meta-summaries'],
    queryFn: fetchMetaSummaries,
  });

  const createMutation = useMutation({
    mutationFn: createMetaSummary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meta-summaries'] });
      toast({
        title: 'Meta-summary created',
        description: 'Your meta-summary has been successfully created.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error creating meta-summary',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMetaSummary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meta-summaries'] });
      toast({
        title: 'Meta-summary deleted',
        description: 'Your meta-summary has been successfully deleted.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error deleting meta-summary',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
    },
  });

  return {
    metaSummaries: data,
    isLoading,
    error,
    createMetaSummary: (params: CreateMetaSummaryParams) => createMutation.mutate(params),
    deleteMetaSummary: (id: string) => deleteMutation.mutate(id),
    isCreating: createMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
};

export const useMetaSummary = (id: string | null) => {
  return useQuery({
    queryKey: ['meta-summary', id],
    queryFn: () => (id ? fetchMetaSummaryById(id) : null),
    enabled: !!id,
  });
};
