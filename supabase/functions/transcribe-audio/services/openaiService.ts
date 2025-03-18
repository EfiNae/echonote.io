
// Handles core communication with OpenAI APIs
const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

export async function callOpenAIChatAPI(
  systemPrompt: string,
  userContent: string,
  model: string = 'gpt-4o-mini',
  temperature: number = 0.3,
  maxTokens: number = 4000
): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  console.log(`Sending request to OpenAI at ${new Date().toISOString()} with model: ${model}`);
  
  const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user", 
          content: userContent
        }
      ],
      temperature: temperature,
      max_tokens: maxTokens
    })
  });

  if (!chatResponse.ok) {
    const chatError = await chatResponse.text();
    console.error('OpenAI Chat API error:', chatError);
    throw new Error(`OpenAI Chat API error: ${chatError}`);
  }

  const result = await chatResponse.json();
  console.log('Successfully received OpenAI response, token usage:', result.usage);
  return result.choices[0].message.content;
}
