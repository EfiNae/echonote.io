
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

// Call the OpenAI API to get a chat completion
export const getChatCompletion = async (messages: any[], enableWebSearch = false, persona?: string): Promise<string> => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    console.error('OPENAI_API_KEY is missing in environment variables');
    throw new Error('Missing OpenAI API key in environment');
  }

  // Select model based on persona
  const model = persona === 'code_tester' ? 'gpt-5-mini-2025-08-07' : 'gpt-4o-mini';

  console.log(`Sending ${messages.length} messages to OpenAI API using ${model} model`);
  console.log(`Persona: ${persona || 'default'}`);
  console.log(`Web search enabled (internal OpenAI): ${enableWebSearch}`);

  try {
    // Log the messages for debugging - count system messages vs. user/assistant messages
    const systemMessages = messages.filter(msg => msg.role === 'system');
    const userMessages = messages.filter(msg => msg.role === 'user');
    const assistantMessages = messages.filter(msg => msg.role === 'assistant');

    console.log(`Message breakdown: ${systemMessages.length} system, ${userMessages.length} user, ${assistantMessages.length} assistant`);

    // Log the last few messages for debugging (redacting content for privacy)
    const lastFewMessages = messages.slice(-3).map(msg => ({
      role: msg.role,
      contentLength: msg.content ? msg.content.length : 0,
      contentPreview: msg.content ? `${msg.content.substring(0, 30)}...` : 'empty'
    }));
    console.log('Last few messages:', JSON.stringify(lastFewMessages));

    // Check if any system messages contain search results
    const hasSearchResults = systemMessages.some(msg =>
      msg.content && msg.content.includes('Here are the search results from the web')
    );
    console.log(`Messages contain search results: ${hasSearchResults}`);

    // Prepare the request body
    const requestBody: any = {
      model: model, // gpt-5-mini-2025-08-07 for code_tester, gpt-4o-mini for others
      messages: messages,
      stream: false,
    };

    // GPT-5 models only support temperature=1 (default)
    // Other models can use custom temperature values
    if (!model.startsWith('gpt-5')) {
      requestBody.temperature = 0.7; // Slightly more creative responses
    }

    // DISABLED: web_search tool type is not supported by OpenAI API
    // The OpenAI API only supports 'function' and 'custom' tool types
    // Web search functionality is handled separately via Brave Search integration
    // if (enableWebSearch) {
    //   requestBody.tools = [
    //     {
    //       type: "web_search",
    //       config: {
    //         provider: "google"
    //       }
    //     }
    //   ];
    //   requestBody.tool_choice = "auto";
    // }
    
    console.log('Sending request to OpenAI API...');
    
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
    
    // Check if the response contains citations [1], [2], etc.
    const citationPattern = /\[\d+\]/;
    const containsCitations = citationPattern.test(output);
    console.log(`Response contains citations: ${containsCitations}`);
    
    return output;
  } catch (error) {
    console.error('Error in getChatCompletion:', error.message);
    console.error('Stack trace:', error.stack);
    throw error; // Re-throw to allow for proper error handling upstream
  }
};
