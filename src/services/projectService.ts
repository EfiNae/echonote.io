
import { supabase } from '@/integrations/supabase/client';

export interface BrainstormingProject {
  id: string;
  title: string;
  created_at: string;
}

export const fetchProjects = async (): Promise<BrainstormingProject[]> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('brainstorming_projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching projects:', error);
    throw error;
  }

  return data as BrainstormingProject[];
};

export const createProject = async (title: string = 'New Project'): Promise<BrainstormingProject> => {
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
    console.error('Error creating project:', error);
    throw error;
  }

  return data as BrainstormingProject;
};

export const updateProject = async (id: string, updates: Partial<Omit<BrainstormingProject, 'id' | 'created_at'>>): Promise<void> => {
  const { error } = await supabase
    .from('brainstorming_projects')
    .update(updates)
    .eq('id', id);

  if (error) {
    console.error('Error updating project:', error);
    throw error;
  }
};

export const deleteProject = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('brainstorming_projects')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting project:', error);
    throw error;
  }
};
