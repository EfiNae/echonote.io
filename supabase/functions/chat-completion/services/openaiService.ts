
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

// Call the OpenAI API to get a chat completion
export const getChatCompletion = async (messages: any[], temperature: number = 0.3): Promise<string> => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    throw new Error('Missing OpenAI API key in environment');
  }

  console.log(`Sending ${messages.length} messages to OpenAI API using GPT-4o model with temperature ${temperature}`);
  
  try {
    // Log message structure for debugging (without exposing full content)
    const messageStructure = messages.map(m => ({
      role: m.role,
      contentLength: m.content ? m.content.length : 0,
      contentStart: m.content ? `${m.content.substring(0, 30)}...` : 'empty'
    }));
    console.log('Messages structure:', JSON.stringify(messageStructure));

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAIKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: messages,
        temperature: temperature,
        stream: false,
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, response.statusText);
      
      try {
        const errorDetails = await response.text();
        console.error('OpenAI API error details:', errorDetails);
      } catch (e) {
        console.error('Failed to read error details:', e);
      }
      
      throw new Error(`Failed to call OpenAI API: ${response.status} ${response.statusText}`);
    }

    const responseData = await response.json();
    
    if (!responseData || !responseData.choices || responseData.choices.length === 0) {
      console.error('Invalid response format from OpenAI:', responseData);
      throw new Error('Invalid response format from OpenAI');
    }
    
    const output = responseData.choices[0].message.content;
    console.log('Successfully generated response');
    
    return output;
  } catch (error) {
    console.error('Error in getChatCompletion:', error);
    throw error; // Re-throw to allow proper error handling upstream
  }
};
