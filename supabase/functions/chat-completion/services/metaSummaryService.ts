
import { adminClient } from '../utils/supabaseClient.ts';

// Get meta-summaries for a specific chat by chat ID
export async function getMetaSummariesForChat(chatId: string): Promise<any[]> {
  try {
    console.log(`[metaSummaryService] Fetching meta-summaries for chat: ${chatId}`);
    
    // First get the meta-summary IDs from the junction table
    const { data: attachedMetaSummaries, error: attachedError } = await adminClient
      .from('chat_attached_meta_summaries')
      .select('meta_summary_id')
      .eq('chat_id', chatId);

    if (attachedError) {
      console.error('[metaSummaryService] Error fetching attached meta-summaries:', attachedError);
      throw attachedError;
    }

    if (!attachedMetaSummaries || attachedMetaSummaries.length === 0) {
      console.log('[metaSummaryService] No meta-summaries attached to this chat');
      return [];
    }

    console.log(`[metaSummaryService] Found ${attachedMetaSummaries.length} attached meta-summaries`);
    
    // Extract the meta-summary IDs
    const metaSummaryIds = attachedMetaSummaries.map(item => item.meta_summary_id);

    // Fetch the actual meta-summaries
    const { data: metaSummaries, error: metaSummaryError } = await adminClient
      .from('meta_summaries')
      .select('id, title, content, summaries_included, created_at')
      .in('id', metaSummaryIds);

    if (metaSummaryError) {
      console.error('[metaSummaryService] Error fetching meta-summaries:', metaSummaryError);
      throw metaSummaryError;
    }

    console.log(`[metaSummaryService] Successfully fetched ${metaSummaries?.length || 0} meta-summaries`);
    console.log('[metaSummaryService] Meta-summaries content preview:', 
      metaSummaries?.map(ms => ({ 
        id: ms.id, 
        title: ms.title,
        contentPreview: ms.content ? `${ms.content.substring(0, 50)}...` : 'No content'
      }))
    );
    
    return metaSummaries || [];
  } catch (error) {
    console.error('[metaSummaryService] Error in getMetaSummariesForChat:', error);
    return [];
  }
}
