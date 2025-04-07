
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

// Call the OpenAI API to get a chat completion
export const getChatCompletion = async (messages: any[]): Promise<string> => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    console.error('Missing OpenAI API key in environment');
    throw new Error('Missing OpenAI API key in environment');
  }

  console.log(`Sending ${messages.length} messages to OpenAI API using GPT-4 model`);

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAIKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: messages,
        temperature: 0.7, // Increased temperature for more creative responses
        stream: false,
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, response.statusText)
      const errorDetails = await response.text()
      console.error('OpenAI API error details:', errorDetails)
      throw new Error(`Failed to call OpenAI API: ${response.status} ${response.statusText}`);
    }

    const responseData = await response.json();
    if (!responseData || !responseData.choices || responseData.choices.length === 0) {
      console.error('Invalid response format from OpenAI:', responseData);
      throw new Error('Invalid response format from OpenAI API');
    }
    
    const output = responseData.choices[0].message.content;
    console.log('Successfully generated response');
    
    return output;
  } catch (error) {
    console.error('Error in getChatCompletion:', error);
    throw error; // Re-throw to be handled by the caller
  }
};
