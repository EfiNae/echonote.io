
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

interface UserContext {
  userType?: string;
  field?: string;
  topics?: string;
  ai_preferences?: Record<string, any>;
}

export async function createSummary(
  transcription: string,
  userContext?: UserContext
): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  if (!transcription) {
    throw new Error("No transcription provided for summary generation");
  }

  try {
    console.log("Creating summary with OpenAI");
    
    // Create a system prompt based on user context
    let systemPrompt = "You are an AI assistant that summarizes transcribed text into key points.";
    
    if (userContext?.userType === "student") {
      systemPrompt += " Format the summary as study notes with key concepts, definitions, and important points to remember.";
      
      if (userContext?.field) {
        systemPrompt += ` Focus on concepts relevant to ${userContext.field}.`;
      }
    } else if (userContext?.userType === "professional") {
      systemPrompt += " Format the summary as actionable meeting notes with key decisions, action items, and important discussion points.";
      
      if (userContext?.field) {
        systemPrompt += ` Focus on concepts relevant to ${userContext.field}.`;
      }
    }
    
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: `Please provide a concise summary of the following transcription, highlighting the key points, main ideas, and important details. Organize it in a structured format with bullet points.\n\nTranscription:\n${transcription}`
          }
        ],
        temperature: 0.5,
        max_tokens: 1000
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", errorText);
      throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    console.log("Summary generated successfully");
    
    return data.choices[0].message.content;
  } catch (error) {
    console.error("Error in summaryService:", error);
    throw new Error(`Error generating summary: ${error.message}`);
  }
}
