/**
 * Conversation Summarization Service
 *
 * Generates and manages conversation summaries for token optimization.
 * Automatically summarizes conversations every 20 messages to reduce
 * context sent to OpenAI while preserving understanding.
 */

import { getChatCompletion } from './openaiService.ts';

const SUMMARY_TRIGGER_THRESHOLD = 20;  // Summarize every 20 messages

const SUMMARY_PROMPT = `You are a conversation summarizer. Your task is to create a concise but comprehensive summary of this conversation that preserves:

1. Key topics and decisions discussed
2. Important facts or information mentioned
3. User goals and preferences
4. Action items or next steps
5. Technical details or specifications (database schemas, API endpoints, code decisions, etc.)

Format the summary in 2-3 paragraphs (max 500 tokens). Focus on what matters for continuing this conversation later.

IMPORTANT: If the conversation discusses technical implementation details (like database columns, function names, API structures), include those specific details in the summary.

Conversation to summarize:`;

/**
 * Determines if a new summary should be generated for a chat.
 * Summary is triggered when there are 20+ messages since last summary.
 *
 * @param chatId - The chat ID to check
 * @param adminClient - Supabase admin client
 * @returns Promise<boolean> - True if summary should be generated
 */
export async function shouldGenerateSummary(
  chatId: string,
  adminClient: any
): Promise<boolean> {
  try {
    // Get the most recent summary for this chat
    const { data: lastSummary, error: summaryError } = await adminClient
      .from('conversation_summaries')
      .select('messages_summarized, created_at')
      .eq('chat_id', chatId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();  // Use maybeSingle instead of single to avoid error if no rows

    if (summaryError) {
      console.error('Error fetching last summary:', summaryError);
      // If error, proceed with count check (may be first summary)
    }

    // Get total message count for this chat
    const { count, error: countError } = await adminClient
      .from('brainstorming_chat_messages')
      .select('id', { count: 'exact', head: true })
      .eq('chat_id', chatId);

    if (countError) {
      console.error('Error counting messages:', countError);
      return false;
    }

    const messagesSinceLastSummary = lastSummary
      ? count - lastSummary.messages_summarized
      : count;

    console.log(`Chat ${chatId}: ${count} total messages, ${messagesSinceLastSummary} since last summary`);

    return messagesSinceLastSummary >= SUMMARY_TRIGGER_THRESHOLD;
  } catch (error) {
    console.error('Error in shouldGenerateSummary:', error);
    return false;
  }
}

/**
 * Generates a conversation summary using GPT-4o-mini.
 * Filters to user/assistant messages only and creates a comprehensive summary.
 *
 * @param chatId - The chat ID to summarize
 * @param messages - Array of all messages in the conversation
 * @param adminClient - Supabase admin client
 * @returns Promise<string | null> - The generated summary or null if failed
 */
export async function generateConversationSummary(
  chatId: string,
  messages: any[],
  adminClient: any
): Promise<string | null> {
  try {
    // CRITICAL FIX: Extract note context BEFORE filtering (preserve notes in summary)
    const noteContext = messages
      .filter(m => m.role === 'system' && m.content && m.content.includes('📄 Note'))
      .map(m => m.content)
      .join('\n\n');

    const metaSummaryContext = messages
      .filter(m => m.role === 'system' && m.content && m.content.includes('📊 Meta-Summary'))
      .map(m => m.content)
      .join('\n\n');

    // Filter to user/assistant messages only (exclude system messages)
    const conversationMsgs = messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => `${m.role}: ${m.content}`)
      .join('\n\n');

    if (!conversationMsgs) {
      console.log('No conversation messages to summarize');
      return null;
    }

    // Build summary prompt with note context included
    let summaryPrompt = SUMMARY_PROMPT;

    if (noteContext || metaSummaryContext) {
      summaryPrompt += '\n\nIMPORTANT: The user has attached notes/meta-summaries to this conversation. Include key information from these attachments in your summary:\n\n';

      if (noteContext) {
        summaryPrompt += noteContext + '\n\n';
      }

      if (metaSummaryContext) {
        summaryPrompt += metaSummaryContext + '\n\n';
      }

      console.log(`Including ${noteContext ? 'notes' : ''} ${noteContext && metaSummaryContext ? 'and' : ''} ${metaSummaryContext ? 'meta-summaries' : ''} in conversation summary`);
    }

    const summaryMessages = [
      { role: 'system', content: summaryPrompt },
      { role: 'user', content: conversationMsgs }
    ];

    console.log(`Generating summary for ${messages.length} messages (${conversationMsgs.length} chars)`);
    const summary = await getChatCompletion(summaryMessages, false);

    if (!summary) {
      console.error('Failed to generate summary: Empty response from OpenAI');
      return null;
    }

    // Deactivate old summaries for this chat
    const { error: updateError } = await adminClient
      .from('conversation_summaries')
      .update({ is_active: false })
      .eq('chat_id', chatId)
      .eq('is_active', true);

    if (updateError) {
      console.error('Error deactivating old summaries:', updateError);
      // Continue anyway - not critical
    }

    // Save new summary
    const { error: insertError } = await adminClient
      .from('conversation_summaries')
      .insert({
        chat_id: chatId,
        summary_content: summary,
        messages_summarized: messages.filter(m => m.role === 'user' || m.role === 'assistant').length,
        is_active: true
      });

    if (insertError) {
      console.error('Error saving summary:', insertError);
      return null;
    }

    console.log(`Summary saved for chat ${chatId} (${summary.length} chars)`);
    return summary;

  } catch (error) {
    console.error('Error generating conversation summary:', error);
    return null;
  }
}

/**
 * Retrieves the active summary for a chat.
 *
 * @param chatId - The chat ID
 * @param adminClient - Supabase admin client
 * @returns Promise<string | null> - The active summary or null if none exists
 */
export async function getActiveSummary(
  chatId: string,
  adminClient: any
): Promise<string | null> {
  try {
    const { data, error } = await adminClient
      .from('conversation_summaries')
      .select('summary_content')
      .eq('chat_id', chatId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();  // Use maybeSingle to avoid error if no rows

    if (error) {
      console.error('Error fetching active summary:', error);
      return null;
    }

    return data?.summary_content || null;
  } catch (error) {
    console.error('Error in getActiveSummary:', error);
    return null;
  }
}
