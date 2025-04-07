
// Service to create summaries from transcriptions
import { detectHebrewText, detectRTLText } from "./services/languageDetector.ts";

// OpenAI API key
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

/**
 * Creates a summary and title from the provided transcription using OpenAI
 * @param transcription The transcribed text to summarize
 * @param language The detected language of the transcription
 * @returns Object containing the summary and title
 */
export async function createSummaryWithTitle(
  transcription: string, 
  language: string
): Promise<{ summary: string; title: string }> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  // Determine the appropriate system prompt based on language
  let systemPrompt = "You are an AI assistant that creates concise, well-structured summaries of meeting transcriptions.";
  
  // Check if the transcription contains RTL text
  const hasRTL = detectRTLText(transcription) || detectHebrewText(transcription);
  
  if (hasRTL) {
    systemPrompt += " The text is in a right-to-left language. Format the summary respecting RTL formatting needs.";
  }

  try {
    console.log("Generating summary and title with OpenAI");
    
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { 
            role: "system", 
            content: systemPrompt
          },
          { 
            role: "user", 
            content: `Please summarize the following transcription and also provide a title for it. 
Format your response like this:

TITLE: [Insert a concise, descriptive title here]

SUMMARY:
[Insert your bullet-point summary here. Make it well-structured, with clear sections and key points.]

Transcription:
${transcription}`
          }
        ],
        temperature: 0.5
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const completionText = data.choices[0].message.content;
    
    // Extract title and summary from the completion text
    const titleMatch = completionText.match(/TITLE:\s*(.*?)(?:\n|$)/i);
    const title = titleMatch ? titleMatch[1].trim() : `Meeting Note ${new Date().toLocaleString()}`;
    
    // Everything after "SUMMARY:" is the summary
    const summaryMatch = completionText.match(/SUMMARY:(.+?)(?=TRANSCRIPT|TRANSCRIPTION:|$)/is);
    const summary = summaryMatch ? summaryMatch[1].trim() : completionText;
    
    console.log("Summary and title generated successfully");
    
    return { summary, title };
  } catch (error) {
    console.error("Error creating summary:", error);
    throw new Error(`Failed to generate summary: ${error.message}`);
  }
}
