
// OpenAI client for generating summaries and titles
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

/**
 * Generates a summary and title using OpenAI's GPT model
 * @param transcription The transcribed text to summarize
 * @param systemPrompt The system prompt to guide the model
 * @param language The language of the transcription
 * @returns Object containing the generated summary and title
 */
export async function generateSummary(
  transcription: string,
  systemPrompt: string,
  language: string = "en"
): Promise<{ summary: string; title: string }> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }
  
  // Log the actual prompt being used for summarization
  console.log(`[OPENAI CLIENT] Generating summary using GPT-4o-mini for ${language} content`);
  console.log(`[OPENAI CLIENT] System prompt being used (first 150 chars): ${systemPrompt.substring(0, 150)}...`);
  console.log(`[OPENAI CLIENT] System prompt length: ${systemPrompt.length} characters`);
  console.log(`[OPENAI CLIENT] Full system prompt: ${systemPrompt}`); // Log complete prompt for debugging
  
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Transcription:\n${transcription}` }
        ],
        temperature: 0.3,
        max_tokens: 5000
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[OPENAI CLIENT] OpenAI API error:", errorText);
      throw new Error(`Summary generation failed: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    const aiResponse = result.choices[0].message.content;
    
    // Parse the AI response to extract summary and title
    const titleMatch = aiResponse.match(/TITLE:\s*(.*?)(?:\n|$)/i);
    const summaryMatch = aiResponse.match(/SUMMARY:\s*([\s\S]*?)(?:$)/i);
    
    // Extract and clean title from response
    let title = "";
    if (titleMatch && titleMatch[1]) {
      // Clean title by removing markdown and "Title:" prefix
      title = cleanTitle(titleMatch[1].trim());
    } else {
      title = `Meeting Note ${new Date().toLocaleString()}`;
    }
    
    const summary = summaryMatch ? summaryMatch[1].trim() : aiResponse;
    
    console.log(`[OPENAI CLIENT] Successfully extracted title "${title}" and summary (${summary.length} chars)`);
    
    return { summary, title };
  } catch (error) {
    console.error("[OPENAI CLIENT] Error in OpenAI summary generation:", error);
    throw error;
  }
}

/**
 * Cleans title text by removing markdown formatting and prefixes
 * @param titleText The raw title text from the AI
 * @returns A clean, plain text title
 */
function cleanTitle(titleText: string): string {
  // Remove any markdown formatting (**, ##, etc.)
  let cleanedTitle = titleText.replace(/(\*\*|\*|__|_|##|#)/g, '');
  
  // Remove any "Title:" prefix if present
  cleanedTitle = cleanedTitle.replace(/^Title:\s*/i, '');
  
  // Trim any extra whitespace
  cleanedTitle = cleanedTitle.trim();
  
  // If the title is empty after cleaning, provide a default
  if (!cleanedTitle) {
    cleanedTitle = `Meeting Note ${new Date().toLocaleString()}`;
  }
  
  console.log(`[OPENAI CLIENT] Cleaned title: "${cleanedTitle}" (original: "${titleText}")`);
  
  return cleanedTitle;
}
