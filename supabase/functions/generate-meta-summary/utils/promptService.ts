
import { supabaseClient } from './supabaseClient.ts';

export async function getSystemPrompt(promptId: string): Promise<string> {
  try {
    const { data, error } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', promptId)
      .single();

    if (error) {
      console.error('Error fetching system prompt:', error);
      return 'You are a Meta-Summary generator. You receive up to 3 individual summaries and must produce a concise, combined overview that captures the key points and relationships between them.';
    }

    return data?.content || '';
  } catch (error) {
    console.error('Error in getSystemPrompt:', error);
    return 'You are a Meta-Summary generator. You receive up to 3 individual summaries and must produce a concise, combined overview that captures the key points and relationships between them.';
  }
}
