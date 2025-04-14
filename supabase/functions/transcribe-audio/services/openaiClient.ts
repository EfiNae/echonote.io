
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
  maxTokens: number = 5000  // Increased default from 4000 to 5000
): Promise<string> {
  try {
    // Enhanced logging: Log detailed information about the messages being sent
    console.log(`Calling OpenAI API with model: ${model}, temperature: ${temperature}, maxTokens: ${maxTokens}`);
    
    // Log the number of messages
    console.log(`Sending ${messages.length} messages to OpenAI`);
    
    // Log detailed information about each message, especially the system message
    messages.forEach((msg, index) => {
      if (msg.role === 'system') {
        console.log(`SYSTEM_MESSAGE[${index}]_CONTENT_FULL: ${msg.content}`);
        console.log(`SYSTEM_MESSAGE[${index}]_LENGTH: ${msg.content.length} characters`);
      } else {
        console.log(`Message[${index}] - Role: ${msg.role}, Content Length: ${msg.content.length} chars`);
        console.log(`Message[${index}]_PREVIEW: ${msg.content.substring(0, 100)}...`);
      }
    });
    
    // Create the request body
    const requestBody = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens
    };
    
    // Log a summary of the request we're about to send
    console.log(`OpenAI API Request Summary: model=${model}, messages=${messages.length}, temperature=${temperature}, max_tokens=${maxTokens}`);
    
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", errorText);
      throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
    }

    const data: OpenAIResponse = await response.json();
    // Log a preview of the response
    const responseContent = data.choices[0].message.content;
    console.log(`OpenAI Response Preview: ${responseContent.substring(0, 150)}...`);
    console.log(`OpenAI Response Length: ${responseContent.length} characters`);
    
    return responseContent;
  } catch (error) {
    console.error("Error calling OpenAI API:", error);
    throw error;
  }
}
