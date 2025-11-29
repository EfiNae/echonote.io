/**
 * Token Budget Service
 *
 * Manages token counting and budget enforcement for OpenAI API calls.
 * Implements smart message windowing to stay within token limits while
 * preserving important context (system messages, recent conversation).
 */

export const TOKEN_BUDGET = {
  maxConversationHistory: 3000,
  maxNoteContext: 4000,
  maxSystemPrompt: 1000,
  maxTotal: 8000,  // vs current ~14,000
};

/**
 * Estimates token count for a given text.
 * Uses rough approximation: 1 token ≈ 4 characters
 *
 * @param text - The text to estimate tokens for
 * @returns Estimated token count
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  // Rough approximation: 1 token ≈ 4 characters
  return Math.ceil(text.length / 4);
}

/**
 * Enforces token budget on messages array by keeping system messages
 * and as many recent conversation messages as the budget allows.
 *
 * Strategy:
 * 1. ALWAYS keep ALL system messages (prompts, note context) - these are CRITICAL and NEVER truncated
 * 2. Add conversation messages from newest to oldest until budget is reached
 * 3. Never truncate individual messages - either include full message or skip it
 * 4. If system messages exceed budget, keep them anyway - they're required for context
 *
 * IMPORTANT: Notes and meta-summaries in system messages are PROTECTED from truncation.
 * Only conversation history is dropped when budget is exceeded.
 *
 * @param messages - Array of messages to budget
 * @returns Filtered array of messages within token budget
 */
export function enforceTokenBudget(messages: any[]): any[] {
  let totalTokens = 0;
  const budgetedMessages: any[] = [];

  // Separate system messages from conversation messages
  const systemMsgs = messages.filter(m => m.role === 'system');
  const conversationMsgs = messages
    .filter(m => m.role !== 'system')
    .reverse();  // Reverse to process newest first

  // CRITICAL: Add ALL system messages first - NEVER truncated (includes persona, notes, meta-summaries)
  let systemTokens = 0;
  for (const msg of systemMsgs) {
    const tokens = estimateTokens(msg.content);
    totalTokens += tokens;
    systemTokens += tokens;
    budgetedMessages.push(msg);
  }

  // Log if system messages alone exceed budget (they're kept anyway)
  if (systemTokens > TOKEN_BUDGET.maxTotal) {
    console.warn(`⚠️ System messages (${systemTokens} tokens) exceed budget (${TOKEN_BUDGET.maxTotal} tokens) - keeping anyway to preserve note context`);
  }

  // Track which messages we're keeping for logging
  const keptMessageIndices: number[] = [];

  // Add conversation messages from newest to oldest
  for (let i = 0; i < conversationMsgs.length; i++) {
    const msg = conversationMsgs[i];
    const tokens = estimateTokens(msg.content);

    // Check if adding this message would exceed budget
    if (totalTokens + tokens > TOKEN_BUDGET.maxTotal) {
      console.log(`Token budget reached. Stopping at message ${i + 1}/${conversationMsgs.length}`);
      break;  // Stop adding old messages
    }

    totalTokens += tokens;
    budgetedMessages.unshift(msg);  // Add to front since we're processing in reverse
    keptMessageIndices.push(conversationMsgs.length - i - 1);
  }

  // Log budget enforcement details
  const reductionPercent = messages.length > 0
    ? (((messages.length - budgetedMessages.length) / messages.length) * 100).toFixed(1)
    : 0;

  console.log(`Token budget: ${totalTokens}/${TOKEN_BUDGET.maxTotal} tokens`);
  console.log(`Messages: ${budgetedMessages.length}/${messages.length} (${reductionPercent}% reduction)`);
  console.log(`System messages: ${systemMsgs.length}, Conversation messages: ${budgetedMessages.length - systemMsgs.length}`);

  return budgetedMessages;
}

/**
 * Calculates detailed token breakdown for messages array.
 * Useful for monitoring and debugging.
 *
 * @param messages - Array of messages to analyze
 * @returns Token breakdown by message type
 */
export function getTokenBreakdown(messages: any[]): {
  total: number;
  system: number;
  user: number;
  assistant: number;
  messageCount: {
    total: number;
    system: number;
    user: number;
    assistant: number;
  };
} {
  const breakdown = {
    total: 0,
    system: 0,
    user: 0,
    assistant: 0,
    messageCount: {
      total: messages.length,
      system: 0,
      user: 0,
      assistant: 0,
    },
  };

  for (const msg of messages) {
    const tokens = estimateTokens(msg.content);
    breakdown.total += tokens;

    if (msg.role === 'system') {
      breakdown.system += tokens;
      breakdown.messageCount.system++;
    } else if (msg.role === 'user') {
      breakdown.user += tokens;
      breakdown.messageCount.user++;
    } else if (msg.role === 'assistant') {
      breakdown.assistant += tokens;
      breakdown.messageCount.assistant++;
    }
  }

  return breakdown;
}
