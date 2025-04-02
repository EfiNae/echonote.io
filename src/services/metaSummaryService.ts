
import { supabase } from '@/integrations/supabase/client';
import { MetaSummary, CreateMetaSummaryParams } from '@/types/meta-summary';

export const createMetaSummary = async (
  params: CreateMetaSummaryParams
): Promise<MetaSummary> => {
  try {
    const { data, error } = await supabase.functions.invoke('meta-summary', {
      body: {
        noteIds: params.noteIds,
        title: params.title
      }
    });

    if (error) {
      console.error('Error creating meta-summary:', error);
      throw error;
    }

    return data as MetaSummary;
  } catch (error) {
    console.error('Error in createMetaSummary:', error);
    throw error;
  }
};

export const fetchMetaSummaries = async (): Promise<MetaSummary[]> => {
  try {
    // Use type casting to work around the TypeScript limitations with dynamic table names
    const { data, error } = await supabase
      .from('meta_summaries')
      .select('*')
      .order('created_at', { ascending: false }) as { data: MetaSummary[] | null, error: any };

    if (error) {
      console.error('Error fetching meta summaries:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Error in fetchMetaSummaries:', error);
    throw error;
  }
};

export const fetchMetaSummaryById = async (id: string): Promise<MetaSummary> => {
  try {
    // Use type casting to work around the TypeScript limitations with dynamic table names
    const { data, error } = await supabase
      .from('meta_summaries')
      .select('*')
      .eq('id', id)
      .single() as { data: MetaSummary | null, error: any };

    if (error) {
      console.error('Error fetching meta summary:', error);
      throw error;
    }

    if (!data) {
      throw new Error('Meta summary not found');
    }

    return data;
  } catch (error) {
    console.error('Error in fetchMetaSummaryById:', error);
    throw error;
  }
};

export const deleteMetaSummary = async (id: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('meta_summaries')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting meta summary:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error in deleteMetaSummary:', error);
    throw error;
  }
};
