
import { callOpenAIChatCompletion } from "./openaiClient.ts";

/**
 * Generates a concise title based on the summary text
 */
export async function generateTitleFromSummary(
  summary: string,
  language: string = "en"
): Promise<string> {
  console.log("Generating title from summary");
  
  // Take only the first part of the summary for generating the title
  // to avoid overwhelming the API with very long summaries
  const truncatedSummary = summary.slice(0, 2000);
  
  // Build the system prompt for title generation
  const systemPrompt = `You are an AI that generates concise, descriptive note titles.

Given a summary of a note's content, please produce a short title (under 10 words) that captures the core discussion.
If there is a central person's name, include it if relevant. Avoid generic words like "summary," "note," or "transcript."

You MUST respond with ONLY the title text and nothing else - no explanations, no quotation marks, nothing but the title itself.`;

  // Create the messages array for the API call
  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: `Given this summary of the note's content:\n\n"${truncatedSummary}"\n\nPlease produce a short title (under 10 words) in ${language} language.`
    }
  ];
  
  try {
    // Call OpenAI API to generate the title
    const titleResponse = await callOpenAIChatCompletion("gpt-4o-mini", messages, 0.7);
    
    // Clean up the response: remove any quotation marks, trim whitespace
    let cleanTitle = titleResponse.replace(/["']/g, '').trim();
    
    // If the title is too long (over 100 chars), truncate it and add ellipsis
    if (cleanTitle.length > 100) {
      cleanTitle = cleanTitle.substring(0, 97) + '...';
    }
    
    // If we somehow got an empty title, use a default
    if (!cleanTitle || cleanTitle.length < 3) {
      const date = new Date().toLocaleDateString();
      return `Meeting Note ${date}`;
    }
    
    return cleanTitle;
  } catch (error) {
    console.error("Error in title generation:", error);
    
    // Provide a fallback title if generation fails
    const date = new Date().toLocaleDateString();
    return `Meeting Note ${date}`;
  }
}
