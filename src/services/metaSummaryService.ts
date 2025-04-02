
import { supabase } from '@/integrations/supabase/client';
import { MetaSummary } from '@/types/meta-summary';
import { toast } from '@/hooks/use-toast';

export const createMetaSummary = async (
  title: string,
  content: string,
  summariesIncluded: string[]
): Promise<MetaSummary | null> => {
  try {
    const user = await supabase.auth.getUser();
    
    if (!user.data?.user) {
      throw new Error('User not authenticated');
    }
    
    const { data, error } = await supabase
      .from('meta_summaries')
      .insert({
        title,
        content,
        summaries_included: summariesIncluded,
        user_id: user.data.user.id
      })
      .select('*')
      .single();
    
    if (error) {
      throw error;
    }
    
    return data as MetaSummary;
  } catch (error) {
    console.error('Error creating meta summary:', error);
    toast({
      title: 'Failed to create meta summary',
      description: error instanceof Error ? error.message : 'Unknown error occurred',
      variant: 'destructive',
    });
    return null;
  }
};

export const fetchMetaSummaries = async (): Promise<MetaSummary[]> => {
  try {
    const { data, error } = await supabase
      .from('meta_summaries')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (error) {
      throw error;
    }
    
    return data as MetaSummary[];
  } catch (error) {
    console.error('Error fetching meta summaries:', error);
    return [];
  }
};

export const fetchMetaSummaryById = async (id: string): Promise<MetaSummary | null> => {
  try {
    const { data, error } = await supabase
      .from('meta_summaries')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error) {
      throw error;
    }
    
    return data as MetaSummary;
  } catch (error) {
    console.error('Error fetching meta summary by id:', error);
    return null;
  }
};

export const deleteMetaSummary = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('meta_summaries')
      .delete()
      .eq('id', id);
      
    if (error) {
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error deleting meta summary:', error);
    toast({
      title: 'Failed to delete meta summary',
      description: error instanceof Error ? error.message : 'Unknown error occurred',
      variant: 'destructive',
    });
    return false;
  }
};
