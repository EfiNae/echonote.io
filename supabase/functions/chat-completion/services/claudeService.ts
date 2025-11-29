// deno-lint-ignore-file no-explicit-any

// Call the Claude API to get a chat completion
export const getClaudeChatCompletion = async (messages: any[]): Promise<string> => {
  const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY');

  if (!anthropicKey) {
    console.error('ANTHROPIC_API_KEY is missing in environment variables');
    throw new Error('Missing Anthropic API key in environment');
  }

  // Claude Haiku 4.5 (fast and efficient model for code testing, released October 2025)
  const model = 'claude-haiku-4-5';

  console.log(`Sending ${messages.length} messages to Claude API using ${model} model`);

  try {
    // Log the messages for debugging
    const systemMessages = messages.filter(msg => msg.role === 'system');
    const userMessages = messages.filter(msg => msg.role === 'user');
    const assistantMessages = messages.filter(msg => msg.role === 'assistant');

    console.log(`Message breakdown: ${systemMessages.length} system, ${userMessages.length} user, ${assistantMessages.length} assistant`);

    // Claude API expects system messages separately from the messages array
    const systemContent = systemMessages.map(msg => msg.content).join('\n\n');
    const conversationMessages = messages.filter(msg => msg.role !== 'system');

    // Prepare the request body for Claude API
    const requestBody: any = {
      model: model,
      max_tokens: 4096,
      messages: conversationMessages,
    };

    // Add system message if present
    if (systemContent) {
      requestBody.system = systemContent;
    }

    console.log('Sending request to Claude API...');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Claude API error:', response.status, response.statusText);
      console.error('Claude API error details:', errorText);

      throw new Error(`Failed to call Claude API: ${response.status} ${response.statusText}`);
    }

    const responseData = await response.json();

    if (!responseData.content || !responseData.content.length) {
      console.error('Invalid response format from Claude:', JSON.stringify(responseData));
      throw new Error('Invalid response format from Claude');
    }

    // Claude returns content as an array of content blocks
    const output = responseData.content[0].text;
    console.log('Successfully generated response with length:', output.length);
    console.log('Response preview:', output.substring(0, 50) + '...');

    return output;
  } catch (error) {
    console.error('Error in getClaudeChatCompletion:', error.message);
    console.error('Stack trace:', error.stack);
    throw error;
  }
};
