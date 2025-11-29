
// Create OpenAI client
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") || '';

if (!OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY environment variable");
}

export async function getChatCompletion(messages: any[]): Promise<string> {
  try {
    console.log(`Sending ${messages.length} messages to OpenAI`);
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',  // Using GPT-5-nano for cost-effective summarization
        messages: messages,
        temperature: 0.3,  // Lower temperature for more focused responses
        max_completion_tokens: 5000  // Updated from max_tokens for newer OpenAI models
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('OpenAI API error:', errorData);
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('OpenAI response received successfully');
    
    if (!data.choices || data.choices.length === 0) {
      console.error('Invalid response format from OpenAI:', data);
      throw new Error('Invalid response format from OpenAI');
    }

    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling OpenAI API:', error);
    throw new Error('Failed to generate text with OpenAI: ' + error.message);
  }
}
