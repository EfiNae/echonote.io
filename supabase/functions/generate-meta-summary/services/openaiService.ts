
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

// Call the OpenAI API to get a chat completion
export const getChatCompletion = async (messages: any[]): Promise<string> => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    throw new Error('Missing OpenAI API key in environment');
  }

  console.log(`Sending ${messages.length} messages to OpenAI API using GPT-4o model`);
  console.log('First message:', messages[0].content.substring(0, 100) + '...');
  console.log('User message:', messages[1].content.substring(0, 100) + '...');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openAIKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: messages,
      stream: false,
      temperature: 0.2, // Lower temperature for more focused summaries
    }),
  });

  if (!response.ok) {
    console.error('OpenAI API error:', response.status, response.statusText)
    const errorDetails = await response.text()
    console.error('OpenAI API error details:', errorDetails)
    throw new Error('Failed to call OpenAI API');
  }

  const responseData = await response.json();
  const output = responseData.choices[0].message.content;
  console.log('Successfully generated response with length:', output.length);
  console.log('Response preview:', output.substring(0, 100) + '...');
  
  return output;
};
