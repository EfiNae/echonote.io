
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { 
  fetchBrainstormingProjects, 
  createBrainstormingProject, 
  updateBrainstormingProject, 
  deleteBrainstormingProject,
  assignChatToProject,
  BrainstormingProject
} from '@/services/brainstormingProjectService';

export const useBrainstormingProjects = () => {
  const queryClient = useQueryClient();

  const { data: projects = [], isLoading, error } = useQuery({
    queryKey: ['brainstorming-projects'],
    queryFn: fetchBrainstormingProjects,
  });

  const createProjectMutation = useMutation({
    mutationFn: (title?: string) => createBrainstormingProject(title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-projects'] });
      toast({
        title: 'Success',
        description: 'New project created.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to create project.',
        variant: 'destructive',
      });
      console.error('Error creating project:', error);
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<BrainstormingProject, 'id' | 'created_at' | 'user_id'>> }) => 
      updateBrainstormingProject(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-projects'] });
      toast({
        title: 'Success',
        description: 'Project updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update project.',
        variant: 'destructive',
      });
      console.error('Error updating project:', error);
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: deleteBrainstormingProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brainstorming-projects'] });
      // Also invalidate chats since they may have been unlinked from the project
      queryClient.invalidateQueries({ queryKey: ['brainstorming-chats'] });
      toast({
        title: 'Success',
        description: 'Project deleted successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to delete project.',
        variant: 'destructive',
      });
      console.error('Error deleting project:', error);
    },
  });

  const assignChatMutation = useMutation({
    mutationFn: ({ chatId, projectId }: { chatId: string; projectId: string | null }) => 
      assignChatToProject(chatId, projectId),
    onSuccess: () => {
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
  });

  return {
    projects,
    isLoading,
    error,
    createProject: createProjectMutation.mutateAsync,
    isCreating: createProjectMutation.isPending,
    updateProject: updateProjectMutation.mutate,
    isUpdating: updateProjectMutation.isPending,
    deleteProject: deleteProjectMutation.mutate,
    isDeleting: deleteProjectMutation.isPending,
    assignChatToProject: assignChatMutation.mutateAsync,
    isAssigning: assignChatMutation.isPending,
  };
};
