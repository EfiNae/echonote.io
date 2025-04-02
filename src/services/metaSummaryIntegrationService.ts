
import { supabase } from '@/integrations/supabase/client';
import { MetaSummary } from '@/types/meta-summary';

export interface MetaSummaryContext {
  metaSummaryId: string;
  context: string;
  title: string;
}

// Send the meta-summary content to the chat context
export const addMetaSummaryToChat = async (
  chatId: string,
  metaSummaryId: string
): Promise<void> => {
  try {
    // First, fetch the meta-summary to get its content
    const { data: metaSummary, error: fetchError } = await supabase
      .from('meta_summaries')
      .select('*')
      .eq('id', metaSummaryId)
      .single();
    
    if (fetchError || !metaSummary) {
      console.error('Error fetching meta-summary:', fetchError);
      throw new Error('Failed to fetch meta-summary');
    }
    
    // Create a system message for the meta-summary
    await supabase
      .from('brainstorming_chat_messages')
      .insert({
        chat_id: chatId,
        role: 'system',
        content: `Meta-summary added to the conversation: "${metaSummary.title}"\n\n${metaSummary.content}`
      });
    
    // Create a special entry in a new join table to track which meta-summaries are attached to which chats
    await supabase
      .from('chat_attached_meta_summaries')
      .insert({
        chat_id: chatId,
        meta_summary_id: metaSummaryId,
        user_id: (await supabase.auth.getUser()).data.user?.id
      });
    
    console.log(`Successfully added meta-summary ${metaSummaryId} to chat ${chatId}`);
  } catch (error) {
    console.error('Error adding meta-summary to chat:', error);
    throw error;
  }
};

// Fetch all meta-summaries attached to a specific chat
export const fetchChatMetaSummaries = async (chatId: string): Promise<MetaSummary[]> => {
  try {
    const { data, error } = await supabase
      .from('chat_attached_meta_summaries')
      .select('meta_summary_id')
      .eq('chat_id', chatId);
    
    if (error) {
      console.error('Error fetching chat meta-summaries:', error);
      throw error;
    }
    
    if (!data || data.length === 0) {
      return [];
    }
    
    // Extract the meta-summary IDs
    const metaSummaryIds = data.map(item => item.meta_summary_id);
    
    // Fetch the actual meta-summaries
    const { data: metaSummaries, error: fetchError } = await supabase
      .from('meta_summaries')
      .select('*')
      .in('id', metaSummaryIds);
    
    if (fetchError) {
      console.error('Error fetching meta-summaries by IDs:', fetchError);
      throw fetchError;
    }
    
    return metaSummaries || [];
  } catch (error) {
    console.error('Error in fetchChatMetaSummaries:', error);
    return [];
  }
};

// Remove a meta-summary from a chat
export const removeMetaSummaryFromChat = async (chatId: string, metaSummaryId: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('chat_attached_meta_summaries')
      .delete()
      .eq('chat_id', chatId)
      .eq('meta_summary_id', metaSummaryId);
    
    if (error) {
      console.error('Error removing meta-summary from chat:', error);
      throw error;
    }
    
    // Add a system message indicating the meta-summary was removed
    await supabase
      .from('brainstorming_chat_messages')
      .insert({
        chat_id: chatId,
        role: 'system',
        content: `Meta-summary has been removed from the conversation.`
      });
    
    console.log(`Successfully removed meta-summary ${metaSummaryId} from chat ${chatId}`);
  } catch (error) {
    console.error('Error in removeMetaSummaryFromChat:', error);
    throw error;
  }
};
