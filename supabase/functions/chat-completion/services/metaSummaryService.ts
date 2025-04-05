
import { supabaseClient } from '../utils/supabaseClient.ts';

// Get meta-summaries for a specific chat by chat ID
export async function getMetaSummariesForChat(chatId: string): Promise<any[]> {
  try {
    // First get the meta-summary IDs from the junction table
    const { data: attachedMetaSummaries, error: attachedError } = await supabaseClient
      .from('chat_attached_meta_summaries')
      .select('meta_summary_id')
      .eq('chat_id', chatId);

    if (attachedError) {
      console.error('Error fetching attached meta-summaries:', attachedError);
      throw attachedError;
    }

    if (!attachedMetaSummaries || attachedMetaSummaries.length === 0) {
      return [];
    }

    // Extract the meta-summary IDs
    const metaSummaryIds = attachedMetaSummaries.map(item => item.meta_summary_id);

    // Fetch the actual meta-summaries
    const { data: metaSummaries, error: metaSummaryError } = await supabaseClient
      .from('meta_summaries')
      .select('id, title, content, summaries_included, created_at')
      .in('id', metaSummaryIds);

    if (metaSummaryError) {
      console.error('Error fetching meta-summaries:', metaSummaryError);
      throw metaSummaryError;
    }

    return metaSummaries || [];
  } catch (error) {
    console.error('Error in getMetaSummariesForChat:', error);
    return [];
  }
}
