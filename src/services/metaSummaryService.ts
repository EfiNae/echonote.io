
import { supabase } from '@/integrations/supabase/client';

export interface MetaSummary {
  id: string;
  user_id: string;
  title: string;
  content: string;
  summaries_included: string[];
  created_at: string;
}

export const fetchMetaSummaries = async (): Promise<MetaSummary[]> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('meta_summaries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching meta summaries:', error);
    throw error;
  }

  return data as MetaSummary[];
};

export const createMetaSummary = async (
  noteIds: string[], 
  title: string
): Promise<MetaSummary> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }
  
  if (noteIds.length > 3) {
    throw new Error('Maximum of 3 notes allowed for meta-summary');
  }
  
  const { data, error } = await supabase.functions.invoke('generate-meta-summary', {
    body: {
      noteIds,
      title,
      userId: session.session.user.id
    }
  });
  
  if (error || !data.success) {
    console.error('Error creating meta summary:', error || data.error);
    throw error || new Error(data.error || 'Failed to create meta-summary');
  }
  
  return data.metaSummary;
};

export const getMetaSummary = async (id: string): Promise<MetaSummary> => {
  const { data, error } = await supabase
    .from('meta_summaries')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching meta summary:', error);
    throw error;
  }

  return data as MetaSummary;
};

export const deleteMetaSummary = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('meta_summaries')
    .delete()
    .eq('id', id);
    
  if (error) {
    console.error('Error deleting meta summary:', error);
    throw error;
  }
};

export const attachMetaSummaryToChat = async (
  chatId: string, 
  metaSummaryId: string
): Promise<void> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error('Not authenticated');
  }
  
  try {
    const { error } = await supabase
      .from('chat_attached_meta_summaries')
      .insert({
        chat_id: chatId,
        meta_summary_id: metaSummaryId,
        user_id: session.session.user.id
      });
      
    if (error) {
      console.error('Error attaching meta summary to chat:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error in attachMetaSummaryToChat:', error);
    throw error;
  }
};

export const removeMetaSummaryFromChat = async (
  chatId: string, 
  metaSummaryId: string
): Promise<void> => {
  try {
    const { error } = await supabase
      .from('chat_attached_meta_summaries')
      .delete()
      .eq('chat_id', chatId)
      .eq('meta_summary_id', metaSummaryId);
      
    if (error) {
      console.error('Error removing meta summary from chat:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error in removeMetaSummaryFromChat:', error);
    throw error;
  }
};

export const fetchChatMetaSummaries = async (chatId: string): Promise<MetaSummary[]> => {
  try {
    const { data: attachedMetaSummaries, error: attachedError } = await supabase
      .from('chat_attached_meta_summaries')
      .select('meta_summary_id')
      .eq('chat_id', chatId);
      
    if (attachedError) {
      console.error('Error fetching attached meta summaries:', attachedError);
      throw attachedError;
    }
    
    if (!attachedMetaSummaries || attachedMetaSummaries.length === 0) {
      return [];
    }
    
    const metaSummaryIds = attachedMetaSummaries.map(item => item.meta_summary_id);
    
    const { data, error } = await supabase
      .from('meta_summaries')
      .select('*')
      .in('id', metaSummaryIds);
      
    if (error) {
      console.error('Error fetching meta summaries for chat:', error);
      throw error;
    }
    
    return data as MetaSummary[];
  } catch (error) {
    console.error('Error in fetchChatMetaSummaries:', error);
    throw error;
  }
};
