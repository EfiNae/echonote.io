
// Client for making OpenAI API requests
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

if (!OPENAI_API_KEY) {
  console.error("OPENAI_API_KEY environment variable is not set");
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export async function callOpenAIChatCompletion(
  model: string,
  messages: Array<{ role: string; content: string }>,
  temperature: number = 0.3,
  maxTokens: number = 5000
): Promise<string> {
  try {
    // Log the actual prompt being sent to OpenAI for debugging
    const systemMessage = messages.find(msg => msg.role === "system");
    if (systemMessage) {
      console.log("Using system prompt for OpenAI call:", {
        model,
        promptPreview: systemMessage.content.substring(0, 100) + "...",
        promptLength: systemMessage.content.length,
        temperature,
        maxTokens
      });
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", errorText);
      throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
    }

    const data: OpenAIResponse = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error("Error calling OpenAI API:", error);
    throw error;
  }
}
