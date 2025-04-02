
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Note } from '@/types/notes';
import { MetaSummary } from '@/types/meta-summary';

// Type assertion for chat_attached_meta_summaries table
type ChatAttachedMetaSummary = {
  id: string;
  chat_id: string;
  meta_summary_id: string;
  user_id: string;
  created_at: string;
};

export const addMetaSummaryToChat = async ({ 
  chatId, 
  metaSummaryId 
}: { 
  chatId: string;
  metaSummaryId: string; 
}): Promise<boolean> => {
  try {
    const user = await supabase.auth.getUser();
    
    if (!user.data?.user) {
      throw new Error('User not authenticated');
    }

    // Using type assertion to handle the table not in the types
    const { error } = await (supabase
      .from('chat_attached_meta_summaries') as any)
      .insert({
        chat_id: chatId,
        meta_summary_id: metaSummaryId,
        user_id: user.data.user.id
      });
    
    if (error) {
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error adding meta summary to chat:', error);
    toast({
      title: 'Failed to attach meta summary',
      description: error instanceof Error ? error.message : 'Unknown error occurred',
      variant: 'destructive',
    });
    return false;
  }
};

export const removeMetaSummaryFromChat = async (chatId: string, metaSummaryId: string): Promise<boolean> => {
  try {
    // Using type assertion to handle the table not in the types
    const { error } = await (supabase
      .from('chat_attached_meta_summaries') as any)
      .delete()
      .eq('chat_id', chatId)
      .eq('meta_summary_id', metaSummaryId);
    
    if (error) {
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error removing meta summary from chat:', error);
    toast({
      title: 'Failed to detach meta summary',
      description: error instanceof Error ? error.message : 'Unknown error occurred',
      variant: 'destructive',
    });
    return false;
  }
};

export const fetchMetaSummariesForChat = async (chatId: string): Promise<MetaSummary[]> => {
  try {
    // Using type assertion to handle the table not in the types
    const { data: attachments, error: attachmentsError } = await (supabase
      .from('chat_attached_meta_summaries') as any)
      .select('meta_summary_id')
      .eq('chat_id', chatId);
    
    if (attachmentsError) {
      throw attachmentsError;
    }
    
    if (!attachments || attachments.length === 0) {
      return [];
    }
    
    const metaSummaryIds = attachments.map((item: { meta_summary_id: string }) => item.meta_summary_id);
    
    const { data: metaSummaries, error: metaSummariesError } = await supabase
      .from('meta_summaries')
      .select('*')
      .in('id', metaSummaryIds);
    
    if (metaSummariesError) {
      throw metaSummariesError;
    }
    
    return metaSummaries as MetaSummary[];
  } catch (error) {
    console.error('Error fetching meta summaries for chat:', error);
    return [];
  }
};

export const getNotesByIds = async (noteIds: string[]): Promise<Note[]> => {
  if (noteIds.length === 0) return [];
  
  try {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .in('id', noteIds);
    
    if (error) {
      throw error;
    }
    
    return data as Note[];
  } catch (error) {
    console.error('Error fetching notes by ids:', error);
    return [];
  }
};
