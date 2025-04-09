// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

// Call the OpenAI API to get a chat completion
export const getChatCompletion = async (messages: any[], enableWebSearch = false): Promise<string> => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    console.error('OPENAI_API_KEY is missing in environment variables');
    throw new Error('Missing OpenAI API key in environment');
  }

  console.log(`Sending ${messages.length} messages to OpenAI API using GPT-4o model`);
  console.log(`Web search enabled (internal OpenAI): ${enableWebSearch}`);
  
  try {
    // Log the first few messages for debugging (redacting content for privacy)
    const logMessages = messages.slice(0, 3).map(msg => ({
      role: msg.role,
      contentLength: msg.content ? msg.content.length : 0,
      contentPreview: msg.content ? `${msg.content.substring(0, 30)}...` : 'empty'
    }));
    console.log('Message sample:', JSON.stringify(logMessages));
    
    // Prepare the request body
    const requestBody: any = {
      model: 'gpt-4o',
      messages: messages,
      stream: false,
    };
    
    // Add web search tools if enabled (using OpenAI's built-in search)
    // Note: We're now primarily using our Brave Search implementation, but keeping
    // this code in case we want to switch back to OpenAI's built-in search
    if (enableWebSearch) {
      requestBody.tools = [
        {
          type: "web_search",
          config: { 
            provider: "google" 
          }
        }
      ];
      requestBody.tool_choice = "auto";
    }
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAIKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, response.statusText);
      console.error('OpenAI API error details:', errorText);
      
      // More detailed error information
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error) {
          console.error('OpenAI error type:', errorJson.error.type);
          console.error('OpenAI error message:', errorJson.error.message);
          console.error('OpenAI error param:', errorJson.error.param);
          console.error('OpenAI error code:', errorJson.error.code);
        }
      } catch (parseError) {
        console.error('Error parsing OpenAI error response');
      }
      
      throw new Error(`Failed to call OpenAI API: ${response.status} ${response.statusText}`);
    }

    const responseData = await response.json();
    
    if (!responseData.choices || !responseData.choices.length) {
      console.error('Invalid response format from OpenAI:', JSON.stringify(responseData));
      throw new Error('Invalid response format from OpenAI');
    }
    
    const output = responseData.choices[0].message.content;
    console.log('Successfully generated response with length:', output.length);
    console.log('Response preview:', output.substring(0, 50) + '...');
    
    // Log if web search was used
    if (responseData.choices[0].message.tool_calls) {
      console.log('Web search was used in the response');
    }
    
    return output;
  } catch (error) {
    console.error('Error in getChatCompletion:', error.message);
    console.error('Stack trace:', error.stack);
    throw error; // Re-throw to allow for proper error handling upstream
  }
};
