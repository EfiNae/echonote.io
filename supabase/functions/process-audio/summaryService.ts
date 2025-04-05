
// Summary generation service using OpenAI
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

/**
 * Creates a summary and title from transcription text
 * @param transcription The text to summarize
 * @param language The language of the text
 * @returns Object containing the summary and title
 */
export async function createSummaryWithTitle(
  transcription: string,
  language: string = "en"
): Promise<{ summary: string; title: string }> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  if (!transcription || transcription.trim().length === 0) {
    throw new Error("No transcription text provided");
  }

  try {
    const langLabel = language === "he" ? "Hebrew" : 
                     language === "ar" ? "Arabic" : "English";

    // System prompt that gives instructions to the model
    const systemPrompt = `You are a meeting transcription assistant that creates concise, structured summaries of recorded conversations or lectures. 
Your task is to analyze the provided transcription and generate:
1. A clear, specific TITLE that accurately reflects the main topic (max 10 words)
2. A well-structured SUMMARY with key points, action items, and important details (max 500 words)

Use Markdown formatting with headings, bullet points, and bold text for key information.
This content is in ${langLabel}.`;

    // Send the transcription to OpenAI for summarization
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
          { role: "user", content: `Please create a summary and title for this transcription:\n\n${transcription}` }
        ],
        temperature: 0.5
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", errorText);
      throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    const generatedText = data.choices[0].message.content;

    // Extract title and summary from the generated text
    const titleMatch = generatedText.match(/^#\s+(.+?)(?:\n|$)/m) ||
                       generatedText.match(/^(.+?)(?:\n|$)/m);
    
    const title = titleMatch ? titleMatch[1].replace(/^#+\s*/, '').trim() : 
                 `Meeting Note ${new Date().toLocaleString()}`;
    
    // Remove the title line to get just the summary
    let summary = generatedText.replace(/^#\s+.+?\n+/, '').trim();
    
    // If no nice formatting was applied, add some basic structure
    if (!summary.includes('#') && !summary.includes('-') && !summary.includes('*')) {
      summary = `## Summary\n\n${summary}`;
    }

    return { summary, title };
  } catch (error) {
    console.error("Error generating summary:", error);
    throw new Error(`Failed to generate summary: ${error.message}`);
  }
}
