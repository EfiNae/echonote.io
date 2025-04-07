
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

// Call the OpenAI API to get a chat completion
export const getChatCompletion = async (messages: any[]): Promise<string> => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    console.error('Missing OpenAI API key in environment');
    throw new Error('Missing OpenAI API key in environment');
  }

  console.log(`Sending ${messages.length} messages to OpenAI API using GPT-4o model`);

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAIKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',  // Using gpt-4o instead of gpt-4o-mini for better quality
        messages: messages,
        temperature: 0.8, // Increased temperature for more creative responses
        stream: false,
        max_tokens: 1500, // Setting a reasonable max tokens limit
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, response.statusText);
      try {
        const errorDetails = await response.json();
        console.error('OpenAI API error details:', JSON.stringify(errorDetails));
      } catch (e) {
        const errorText = await response.text();
        console.error('OpenAI API error text:', errorText);
      }
      throw new Error(`Failed to call OpenAI API: ${response.status} ${response.statusText}`);
    }

    const responseData = await response.json();
    if (!responseData || !responseData.choices || responseData.choices.length === 0) {
      console.error('Invalid response format from OpenAI:', responseData);
      throw new Error('Invalid response format from OpenAI API');
    }
    
    const output = responseData.choices[0].message.content;
    console.log('Successfully generated response from OpenAI', {
      firstFewChars: output.substring(0, 50) + '...',
      totalChars: output.length
    });
    
    return output;
  } catch (error) {
    console.error('Error in getChatCompletion:', error);
    throw error; // Re-throw to be handled by the caller
  }
};
