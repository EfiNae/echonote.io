
// Handles getting summaries from OpenAI Chat API
const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

// Default system prompt as a reliable fallback
const DEFAULT_SYSTEM_PROMPT = `You are an expert note-taking assistant designed to help professionals and students.

Your task is to create a clear, well-structured summary of the following meeting or lecture transcription.

Key guidelines:
1. Identify and organize ONLY the topics ACTUALLY discussed in the transcription - do NOT force topics into predefined categories.
2. Extract the most important information, decisions, action items, and key points.
3. Only mention topics that are genuinely present in the discussion.
4. Format with proper headings, bullet points, and numbered lists for clarity.
5. Maintain the original tone and terminology used in the meeting.
6. Avoid creating categories or sections that aren't directly mentioned in the conversation.
7. Focus on capturing the actual structure of the meeting or discussion rather than imposing a structure.

Your summary should be comprehensive yet concise, capturing all essential information while eliminating redundancy.`;

export async function generateSummary(
  transcription: string,
  maxChunkLength = 14000
): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    console.log('Starting summary generation process with transcription length:', transcription.length);
    
    let systemPrompt;
    
    try {
      // Only fetch system prompt here, at the beginning of the summary generation
      console.log('Attempting to fetch system prompt from database...');
      systemPrompt = await fetchSystemPrompt();
      console.log('System prompt successfully fetched from database.');
    } catch (error) {
      // Use default prompt if fetching fails
      console.error('Error fetching system prompt:', error.message);
      console.log('Using default system prompt as fallback');
      systemPrompt = DEFAULT_SYSTEM_PROMPT;
    }
    
    console.log(`Using system prompt with length: ${systemPrompt.length} characters`);
    console.log('First 100 chars of system prompt:', systemPrompt.substring(0, 100) + '...');

    if (transcription.length > maxChunkLength) {
      console.log(`Transcription exceeds max length (${transcription.length} > ${maxChunkLength}), processing in chunks...`);
      return await processSummaryInChunks(transcription, systemPrompt, maxChunkLength);
    }

    console.log(`Processing complete transcription (${transcription.length} chars) in a single request...`);
    return await getSingleSummary(transcription, systemPrompt);
  } catch (error) {
    console.error('Error in generateSummary:', error);
    console.log('Falling back to default system prompt due to error');
    
    // Fallback to default system prompt for any errors
    if (transcription.length > maxChunkLength) {
      return await processSummaryInChunks(transcription, DEFAULT_SYSTEM_PROMPT, maxChunkLength);
    }
    
    return await getSingleSummary(transcription, DEFAULT_SYSTEM_PROMPT);
  }
}

// Function to fetch the system prompt from the system_prompts table
async function fetchSystemPrompt(): Promise<string> {
  console.log('Connecting to Supabase to fetch system prompt...');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  if (!supabaseUrl || !supabaseKey) {
    console.error('Supabase credentials not configured');
    throw new Error('Supabase credentials not configured');
  }

  console.log('Making API request to fetch system prompt...');
  let response;
  try {
    response = await fetch(`${supabaseUrl}/rest/v1/system_prompts?name=eq.summarization`, {
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      }
    });
  } catch (error) {
    console.error('Network error when fetching system prompt:', error);
    throw new Error(`Network error when fetching system prompt: ${error.message}`);
  }

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Failed to fetch system prompt:', errorText);
    throw new Error(`Failed to fetch system prompt: ${response.status} ${response.statusText}`);
  }

  let prompts;
  try {
    prompts = await response.json();
  } catch (error) {
    console.error('Error parsing system prompt response:', error);
    throw new Error(`Error parsing system prompt response: ${error.message}`);
  }
  
  if (!prompts || prompts.length === 0) {
    console.error('No system prompt found with name "summarization"');
    throw new Error('System prompt "summarization" not found');
  }

  const prompt = prompts[0].content;
  console.log(`Found system prompt with ID ${prompts[0].id}`);
  return prompt;
}

async function processSummaryInChunks(
  transcription: string,
  systemPrompt: string,
  maxChunkLength: number
): Promise<string> {
  console.log(`Starting chunk processing with system prompt (length: ${systemPrompt.length})`);
  
  // Process in chunks with overlap
  const chunks = [];
  let startIndex = 0;
  
  while (startIndex < transcription.length) {
    const endIndex = Math.min(startIndex + maxChunkLength, transcription.length);
    chunks.push(transcription.substring(startIndex, endIndex));
    startIndex += maxChunkLength - 500; // Overlap by 500 chars to maintain context
  }
  
  console.log(`Divided transcription into ${chunks.length} chunks`);
  
  const chunkSummaries = await Promise.all(
    chunks.map((chunk, i) => getChunkSummary(chunk, systemPrompt, i + 1, chunks.length))
  );

  // If we have multiple summaries, combine them
  if (chunkSummaries.length > 1) {
    console.log('Combining multiple chunk summaries into a final summary');
    const combinedSummary = chunkSummaries.join("\n\n--- Next Section ---\n\n");
    return await getFinalSummary(combinedSummary, systemPrompt);
  }

  return chunkSummaries[0];
}

async function getChunkSummary(
  chunk: string,
  systemPrompt: string,
  chunkNumber: number,
  totalChunks: number
): Promise<string> {
  console.log(`Processing chunk ${chunkNumber}/${totalChunks} with system prompt`);
  
  // Add chunk-specific context to the system prompt
  const enhancedSystemPrompt = `${systemPrompt}\n\nThis is part ${chunkNumber} of ${totalChunks} of a longer transcription.`;
  
  // Sending chat completion request to OpenAI with logging
  console.log(`Sending chat completion request to OpenAI for chunk ${chunkNumber} with the following structure: ${JSON.stringify({
    model: "gpt-4o-mini",
    messageCount: 2,
    systemPromptLength: enhancedSystemPrompt.length,
    transcriptionLength: chunk.length,
    timestamp: new Date().toISOString()
  }, null, 2)}`);

  const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: "system",
          content: enhancedSystemPrompt
        },
        {
          role: "user", 
          content: chunk
        }
      ],
      temperature: 0.3,
      max_tokens: 4000
    })
  });

  if (!chatResponse.ok) {
    const chatError = await chatResponse.text();
    console.error(`OpenAI Chat API error for chunk ${chunkNumber}:`, chatError);
    throw new Error(`OpenAI Chat API error: ${chatError}`);
  }

  const result = await chatResponse.json();
  console.log(`Successfully received OpenAI response for chunk ${chunkNumber}, token usage:`, result.usage);
  return result.choices[0].message.content;
}

async function getFinalSummary(
  combinedSummary: string,
  systemPrompt: string
): Promise<string> {
  console.log('Preparing final summary with system prompt...');
  console.log(`System prompt length: ${systemPrompt.length}, Combined summary length: ${combinedSummary.length}`);

  const finalPrompt = `${systemPrompt}\n\nYou have been given summaries from different parts of a longer transcription. Your task is to:
1. Combine these into one cohesive, well-structured final summary
2. Eliminate any redundancy or repetition
3. Ensure all major topics and decisions are included
4. Organize content under descriptive headings that reflect the actual discussion
5. Highlight action items and key decisions`;

  console.log(`Sending final combination request to OpenAI at ${new Date().toISOString()} with structure:`, {
    model: "gpt-4o-mini",
    messageCount: 2,
    systemPromptLength: finalPrompt.length,
    combinedSummaryLength: combinedSummary.length
  });

  const finalChatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: "system",
          content: finalPrompt
        },
        {
          role: "user", 
          content: combinedSummary
        }
      ],
      temperature: 0.4,
      max_tokens: 4000
    })
  });

  if (!finalChatResponse.ok) {
    const finalChatError = await finalChatResponse.text();
    console.error('OpenAI Chat API error for final summary:', finalChatError);
    throw new Error(`OpenAI Chat API error: ${finalChatError}`);
  }

  const finalResult = await finalChatResponse.json();
  console.log('Successfully received final summary from OpenAI:', {
    tokenUsage: finalResult.usage,
    timestamp: new Date().toISOString()
  });
  
  return finalResult.choices[0].message.content;
}

async function getSingleSummary(
  transcription: string,
  systemPrompt: string
): Promise<string> {
  console.log(`Processing single summary with system prompt (length: ${systemPrompt.length})`);
  console.log(`Transcription length: ${transcription.length} characters`);
  
  console.log(`Sending chat completion request to OpenAI at ${new Date().toISOString()} with structure:`, {
    model: "gpt-4o-mini",
    messageCount: 2,
    systemPromptLength: systemPrompt.length,
    transcriptionLength: transcription.length
  });
  
  const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user", 
          content: transcription
        }
      ],
      temperature: 0.3,
      max_tokens: 4000
    })
  });

  if (!chatResponse.ok) {
    const chatError = await chatResponse.text();
    console.error('OpenAI Chat API error:', chatError);
    throw new Error(`OpenAI Chat API error: ${chatError}`);
  }

  const result = await chatResponse.json();
  console.log('Successfully received summary from OpenAI:', {
    tokenUsage: result.usage,
    timestamp: new Date().toISOString()
  });
  
  return result.choices[0].message.content;
}

