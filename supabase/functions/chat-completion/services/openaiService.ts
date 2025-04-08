
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

// Validate OpenAI messages format
function validateMessages(messages: any[]) {
  if (!Array.isArray(messages)) {
    throw new Error('Invalid messages format: messages must be an array');
  }
  
  if (messages.length === 0) {
    throw new Error('Empty messages array: at least one message is required');
  }
  
  // Validate each message
  return messages.map(msg => {
    // Ensure message is an object
    if (!msg || typeof msg !== 'object') {
      console.warn('Invalid message, defaulting to system message');
      return { role: 'system', content: 'You are a helpful assistant.' };
    }
    
    // Ensure role is valid
    if (!['system', 'user', 'assistant'].includes(msg.role)) {
      console.warn(`Invalid role "${msg.role}", defaulting to "user"`);
      msg.role = 'user';
    }
    
    // Ensure content exists and is a string
    if (typeof msg.content !== 'string') {
      console.warn('Message content is not a string, converting to string');
      msg.content = String(msg.content || '');
    }
    
    return {
      role: msg.role,
      content: msg.content
    };
  });
}

// Standard (non-streaming) chat completion
export const getChatCompletion = async (messages: any[]): Promise<string> => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    console.error('OPENAI_API_KEY is missing in environment variables');
    throw new Error('Missing OpenAI API key in environment');
  }

  try {
    // Add defensive check for empty messages
    if (!Array.isArray(messages) || messages.length === 0) {
      console.warn('Empty or invalid messages array in getChatCompletion, using default message');
      messages = [{ role: 'user', content: 'Hello' }];
    }
  
    // Validate messages
    const validatedMessages = validateMessages(messages);
    console.log(`Sending ${validatedMessages.length} validated messages to OpenAI API using GPT-4o model`);
    
    // Log the first few messages for debugging (redacting content for privacy)
    const logMessages = validatedMessages.slice(0, 3).map(msg => ({
      role: msg.role,
      contentLength: msg.content ? msg.content.length : 0,
      contentPreview: msg.content ? `${msg.content.substring(0, 30)}...` : 'empty'
    }));
    console.log('Message sample:', JSON.stringify(logMessages));
    
    // Set a timeout for the OpenAI API call
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8500); // 8.5 seconds timeout
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAIKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: validatedMessages,
          stream: false,
        }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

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
      
      return output;
    } catch (fetchError) {
      clearTimeout(timeoutId);
      
      // Check if it's an abort error
      if (fetchError.name === 'AbortError') {
        console.error('OpenAI API call timed out');
        throw new Error('The request to OpenAI took too long. Please try again with a simpler message.');
      }
      
      throw fetchError;
    }
  } catch (error) {
    console.error('Error in getChatCompletion:', error.message);
    console.error('Stack trace:', error.stack);
    throw error; // Re-throw to allow for proper error handling upstream
  }
};

// Stream chat completion
export const streamChatCompletion = async (
  messages: any[],
  onChunk: (chunk: string) => void,
  onError: (error: Error) => void,
  onComplete: () => void
) => {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');
  
  if (!openAIKey) {
    console.error('OPENAI_API_KEY is missing in environment variables');
    onError(new Error('Missing OpenAI API key in environment'));
    return;
  }
  
  // Add defensive check for empty messages
  if (!Array.isArray(messages) || messages.length === 0) {
    console.warn('Empty or invalid messages array in streamChatCompletion, using default message');
    messages = [{ role: 'user', content: 'Hello' }];
  }
  
  // Validate messages
  let validatedMessages;
  try {
    validatedMessages = validateMessages(messages);
    console.log(`Streaming ${validatedMessages.length} validated messages to OpenAI API using GPT-4o model`);
  } catch (validationError) {
    console.error('Message validation error:', validationError.message);
    onError(validationError);
    return;
  }
  
  try {
    // Log the first few messages for debugging (redacting content for privacy)
    const logMessages = validatedMessages.slice(0, 3).map(msg => ({
      role: msg.role,
      contentLength: msg.content ? msg.content.length : 0,
      contentPreview: msg.content ? `${msg.content.substring(0, 30)}...` : 'empty'
    }));
    console.log('Message sample for streaming:', JSON.stringify(logMessages));
    
    // Maximum retry attempts
    const MAX_RETRIES = 1; // Reduced retries to avoid CPU timeout
    let retryCount = 0;
    let success = false;
    
    while (retryCount <= MAX_RETRIES && !success) {
      try {
        if (retryCount > 0) {
          console.log(`Retry attempt ${retryCount} of ${MAX_RETRIES}...`);
          
          // Notify the client that we're retrying
          onChunk('\n\n[Reconnecting to AI service...]');
        }
        
        // Set a timeout for the OpenAI API call
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 seconds timeout
        
        try {
          const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${openAIKey}`,
            },
            body: JSON.stringify({
              model: 'gpt-4o',
              messages: validatedMessages,
              stream: true,
            }),
            signal: controller.signal,
          });
          
          clearTimeout(timeoutId);
          
          if (!response.ok) {
            const errorText = await response.text();
            console.error('OpenAI API streaming error:', response.status, response.statusText);
            console.error('OpenAI API streaming error details:', errorText);
            
            if (retryCount < MAX_RETRIES) {
              retryCount++;
              // Exponential backoff (wait longer between each retry)
              await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, retryCount)));
              continue;
            }
            
            throw new Error(`Failed to call OpenAI API: ${response.status} ${response.statusText}`);
          }
          
          if (!response.body) {
            throw new Error('Response body is null');
          }
          
          // Process the stream
          const reader = response.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let buffer = '';
          let streamStartTime = Date.now();
          let isFirstChunk = true;
          
          while (true) {
            // Check if we're about to time out
            if (Date.now() - streamStartTime > 8000) {
              console.warn('Stream processing is taking too long, breaking early');
              success = true;
              onChunk('\n\n[Response truncated to avoid timeout]');
              break;
            }
            
            const { done, value } = await reader.read();
            
            if (done) {
              console.log('Reader indicated stream is done');
              success = true;
              break;
            }
            
            // Track when we receive first chunk for debugging
            if (isFirstChunk) {
              console.log(`First chunk received after ${Date.now() - streamStartTime}ms`);
              isFirstChunk = false;
            }
            
            // Decode the chunk and add it to our buffer
            buffer += decoder.decode(value, { stream: true });
            
            // Process complete lines in the buffer
            let lineEnd = buffer.indexOf('\n');
            while (lineEnd !== -1) {
              const line = buffer.substring(0, lineEnd).trim();
              buffer = buffer.substring(lineEnd + 1);
              
              if (line.startsWith('data: ')) {
                const data = line.substring(6);
                
                // Check for [DONE] message
                if (data === '[DONE]') {
                  console.log('Received [DONE] from OpenAI stream');
                  success = true;
                  break;
                }
                
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.choices && parsed.choices.length > 0) {
                    const delta = parsed.choices[0].delta;
                    if (delta && delta.content) {
                      onChunk(delta.content);
                    }
                  }
                } catch (parseError) {
                  console.error('Error parsing stream data:', parseError);
                  console.error('Raw data:', data);
                }
              }
              
              lineEnd = buffer.indexOf('\n');
            }
            
            // If we successfully processed a chunk, reset the retry counter
            if (retryCount > 0) {
              retryCount = 0;
            }
          }
          
          // Final processing of any remaining buffer content
          if (buffer.trim()) {
            if (buffer.startsWith('data: ')) {
              const data = buffer.substring(6).trim();
              if (data !== '[DONE]') {
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.choices && parsed.choices.length > 0) {
                    const delta = parsed.choices[0].delta;
                    if (delta && delta.content) {
                      onChunk(delta.content);
                    }
                  }
                } catch (parseError) {
                  console.error('Error parsing final buffer data:', parseError);
                }
              }
            }
          }
          
          console.log('Stream completed successfully after', Date.now() - streamStartTime, 'ms');
          onComplete();
          return;
          
        } catch (fetchError) {
          clearTimeout(timeoutId);
          
          // Check if it's an abort error
          if (fetchError.name === 'AbortError') {
            console.error('OpenAI streaming API call timed out');
            
            // Don't retry on timeout, complete with a friendly message
            onChunk('\n\n[The response was taking too long and was truncated. Please try a simpler request.]');
            success = true;
            onComplete();
            return;
          }
          
          throw fetchError;
        }
        
      } catch (attemptError) {
        console.error(`Stream attempt ${retryCount + 1} failed:`, attemptError);
        
        if (retryCount < MAX_RETRIES) {
          retryCount++;
          // Shorter backoff for edge functions
          await new Promise(resolve => setTimeout(resolve, 500 * retryCount));
        } else {
          // All retries failed
          console.error('All streaming attempts failed');
          onError(attemptError);
          return;
        }
      }
    }
    
  } catch (error) {
    console.error('Error in streamChatCompletion:', error.message);
    console.error('Stack trace:', error.stack);
    onError(error);
  }
};
