
import { callOpenAIChatCompletion } from "./openaiClient.ts";

/**
 * Generates a concise title based on the summary text
 */
export async function generateTitleFromSummary(
  summary: string,
  language: string = "en"
): Promise<string> {
  console.log(`[TITLE GENERATOR] Generating title from summary in ${language} language`);
  
  // Take only the first part of the summary for generating the title
  // to avoid overwhelming the API with very long summaries
  const truncatedSummary = summary.slice(0, 2000);
  
  // Build the system prompt for title generation with language-specific instructions
  let systemPrompt = `You are an AI that generates concise, descriptive note titles.

Given a summary of a note's content, please produce a short title (under 10 words) that captures the core discussion.
If there is a central person's name, include it if relevant. Avoid generic words like "summary," "note," or "transcript."

You MUST respond with ONLY the title text and nothing else - no explanations, no quotation marks, nothing but the title itself.`;

  // Add language-specific instructions if not English
  if (language && language !== 'en') {
    switch (language) {
      case 'he':
        systemPrompt += `\n\nכתוב את הכותרת בעברית בלבד.`;
        break;
      case 'ar':
        systemPrompt += `\n\nاكتب العنوان باللغة العربية فقط.`;
        break;
      default:
        // For other languages, add a generic instruction
        const languageName = getLanguageName(language);
        systemPrompt += `\n\nWrite the title in ${languageName} only.`;
    }
  }

  // Create the messages array for the API call
  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: `Given this summary of the note's content:\n\n"${truncatedSummary}"\n\nPlease produce a short title (under 10 words).`
    }
  ];
  
  try {
    // Call OpenAI API to generate the title
    const titleResponse = await callOpenAIChatCompletion("gpt-4o-mini", messages, 0.7);
    
    // Clean up the response
    const cleanTitle = cleanTitleText(titleResponse);
    
    console.log(`[TITLE GENERATOR] Generated clean title: "${cleanTitle}"`);
    return cleanTitle;
  } catch (error) {
    console.error("[TITLE GENERATOR] Error in title generation:", error);
    
    // Provide a fallback title if generation fails
    const date = new Date().toLocaleDateString();
    return `Meeting Note ${date}`;
  }
}

/**
 * Cleans title text by removing markdown formatting, quotes, and prefixes
 * @param titleText The raw title text from the AI
 * @returns A clean, plain text title
 */
function cleanTitleText(titleText: string): string {
  // Remove any markdown formatting (**, ##, etc.)
  let cleanedTitle = titleText.replace(/(\*\*|\*|__|_|##|#)/g, '');
  
  // Remove any "Title:" prefix if present
  cleanedTitle = cleanedTitle.replace(/^Title:\s*/i, '');
  
  // Remove surrounding quotes if present
  cleanedTitle = cleanedTitle.replace(/^["']|["']$/g, '').trim();
  
  // Trim any extra whitespace
  cleanedTitle = cleanedTitle.trim();
  
  // If the title is empty after cleaning, provide a default
  if (!cleanedTitle || cleanedTitle.length < 3) {
    const date = new Date().toLocaleDateString();
    return `Meeting Note ${date}`;
  }
  
  // Limit title length
  if (cleanedTitle.length > 100) {
    cleanedTitle = cleanedTitle.substring(0, 97) + '...';
  }
  
  return cleanedTitle;
}

/**
 * Get the language name from language code
 * @param languageCode The ISO language code
 * @returns The language name in English
 */
function getLanguageName(languageCode: string): string {
  const languageMap: Record<string, string> = {
    'en': 'English',
    'he': 'Hebrew',
    'ar': 'Arabic',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'it': 'Italian',
    'ja': 'Japanese',
    'ko': 'Korean',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'zh': 'Chinese'
  };
  
  return languageMap[languageCode] || languageCode;
}
