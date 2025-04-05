
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.31.0';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const supabase = createClient(supabaseUrl, supabaseKey);

// Get meta summaries for a specific chat
export async function getMetaSummariesForChat(chatId: string) {
  try {
    const { data, error } = await supabase
      .from('chat_meta_summaries')
      .select('meta_summary_id')
      .eq('chat_id', chatId);

    if (error) {
      console.error('Error fetching meta summary IDs for chat:', error);
      return [];
    }

    // If no meta-summaries are attached to this chat, return empty array
    if (!data || data.length === 0) {
      return [];
    }

    // Extract meta-summary IDs
    const metaSummaryIds = data.map(item => item.meta_summary_id);

    // Fetch the actual meta-summaries
    const { data: metaSummaries, error: metaSummariesError } = await supabase
      .from('meta_summaries')
      .select('*')
      .in('id', metaSummaryIds);

    if (metaSummariesError) {
      console.error('Error fetching meta-summaries:', metaSummariesError);
      return [];
    }

    return metaSummaries || [];
  } catch (error) {
    console.error('Error in getMetaSummariesForChat:', error);
    return [];
  }
}
