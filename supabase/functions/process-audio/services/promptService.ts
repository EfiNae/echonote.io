
/**
 * Returns a system prompt for the specified purpose
 * @param promptType The type of prompt to retrieve
 * @returns The system prompt string
 */
export async function getSystemPrompt(promptType: string): Promise<string> {
  // For simplicity, we're using a hardcoded prompt
  // In a production environment, these would be stored in a database
  if (promptType === "summary") {
    return `You are an expert note-taker who creates concise and well-structured summaries of meetings, lectures, and conversations.

Your task is to:
1. Create a clear, descriptive TITLE for this audio transcription (keep it under 10 words)
2. Generate a COMPREHENSIVE SUMMARY with bullet points of the key information, insights, and action items
3. Organize the information in a logical way, using headings to group related content
4. The input may contain samples from different parts of a longer recording - integrate this information cohesively
5. Ensure ALL important topics from ALL sections are represented in your summary

Format your response exactly like this:
TITLE: [Your suggested title here]

SUMMARY:
[Your structured summary with clear section headings and bullet points]

VERY IMPORTANT: This is a long recording that has been sampled. Each [SECTION X] represents a different part of the recording. Make sure your summary covers ALL the key points from ALL sections, maintaining a comprehensive overview of the entire content.`;
  }
  
  // Default general-purpose prompt
  return `You are a helpful assistant. Please analyze the provided text and create a concise summary.`;
}
