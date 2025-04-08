
// Client for streaming OpenAI chat completions
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

interface Message {
  role: string;
  content: string;
}

/**
 * Streams a chat completion from OpenAI
 * @param messages Array of message objects with role and content
 * @param signal Optional AbortSignal for cancellation (handled on the client side)
 * @returns ReadableStream of text chunks
 */
export async function streamChatCompletion(
  messages: Message[]
): Promise<ReadableStream<Uint8Array>> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  console.log("Streaming chat completion with GPT-4o");
  
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages,
      stream: true,
      temperature: 0.3,
    })
    // Note: we removed the signal parameter here as it's handled on the client side
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("OpenAI API error:", errorText);
    throw new Error(`Streaming error: ${response.status} ${errorText}`);
  }

  return response.body!;
}
