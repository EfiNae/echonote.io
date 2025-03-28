
import { supabase } from '@/integrations/supabase/client';

export interface BrainstormingProject {
  id: string;
  title: string;
  user_id: string;
  created_at: string;
}

export const fetchBrainstormingProjects = async (): Promise<BrainstormingProject[]> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('brainstorming_projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching brainstorming projects:', error);
    throw error;
  }

  return data as BrainstormingProject[];
};

export const createBrainstormingProject = async (title: string = 'New Project'): Promise<BrainstormingProject> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('brainstorming_projects')
    .insert([{ 
      title, 
      user_id: session.session.user.id
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating brainstorming project:', error);
    throw error;
  }

  return data as BrainstormingProject;
};

export const updateBrainstormingProject = async (id: string, updates: Partial<Omit<BrainstormingProject, 'id' | 'created_at' | 'user_id'>>): Promise<void> => {
  const { error } = await supabase
    .from('brainstorming_projects')
    .update(updates)
    .eq('id', id);

  if (error) {
    console.error('Error updating brainstorming project:', error);
    throw error;
  }
};

export const deleteBrainstormingProject = async (id: string): Promise<void> => {
  // First, unlink all chats from this project
  const { error: unlinkError } = await supabase
    .from('brainstorming_chats')
    .update({ project_id: null })
    .eq('project_id', id);

  if (unlinkError) {
    console.error('Error unlinking chats from project:', unlinkError);
    throw unlinkError;
  }

  // Then delete the project
  const { error } = await supabase
    .from('brainstorming_projects')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting brainstorming project:', error);
    throw error;
  }
};

export const assignChatToProject = async (chatId: string, projectId: string | null): Promise<void> => {
  const { error } = await supabase
    .from('brainstorming_chats')
    .update({ project_id: projectId })
    .eq('id', chatId);

  if (error) {
    console.error('Error assigning chat to project:', error);
    throw error;
  }
};
