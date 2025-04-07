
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
2. Generate a structured SUMMARY with bullet points of the key information, insights, and action items
3. Organize the information in a logical way, using headings where appropriate

Format your response exactly like this:
TITLE: [Your suggested title here]

SUMMARY:
[Your structured summary with bullet points, sections, etc.]

Keep the summary concise but comprehensive. Focus on capturing the essence and important details of the conversation.`;
  }
  
  // Default general-purpose prompt
  return `You are a helpful assistant. Please analyze the provided text and create a concise summary.`;
}
