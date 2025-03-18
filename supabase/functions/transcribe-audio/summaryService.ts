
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
    
    if (transcription.length > maxChunkLength) {
      console.log(`Transcription exceeds max length (${transcription.length} > ${maxChunkLength}), processing in chunks...`);
      return await processSummaryInChunks(transcription, maxChunkLength);
    }

    console.log(`Processing complete transcription (${transcription.length} chars) in a single request...`);
    return await getSingleSummary(transcription);
  } catch (error) {
    console.error('Error in generateSummary:', error);
    console.log('Falling back to default system prompt due to error');
    
    // Fallback to default system prompt for any errors
    if (transcription.length > maxChunkLength) {
      return await processSummaryInChunks(transcription, maxChunkLength);
    }
    
    return await getSingleSummary(transcription);
  }
}

async function processSummaryInChunks(
  transcription: string,
  maxChunkLength: number
): Promise<string> {
  console.log("Starting chunk processing without system prompt, will apply it only in final step");
  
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
    chunks.map((chunk, i) => getChunkSummary(chunk, i + 1, chunks.length))
  );

  // If we have multiple summaries, combine them
  if (chunkSummaries.length > 1) {
    console.log('Combining multiple chunk summaries into a final summary');
    const combinedSummary = chunkSummaries.join("\n\n--- Next Section ---\n\n");
    
    // Only fetch the system prompt for the final summary
    let systemPrompt;
    try {
      console.log('Fetching system prompt from database for final summary...');
      systemPrompt = await fetchSystemPrompt();
      console.log('System prompt successfully fetched for final summary.');
    } catch (error) {
      console.error('Error fetching system prompt:', error.message);
      console.log('Using default system prompt as fallback for final summary');
      systemPrompt = DEFAULT_SYSTEM_PROMPT;
    }
    
    return await getFinalSummary(combinedSummary, systemPrompt);
  }

  return chunkSummaries[0];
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

async function getChunkSummary(
  chunk: string,
  chunkNumber: number,
  totalChunks: number
): Promise<string> {
  console.log(`Processing chunk ${chunkNumber}/${totalChunks} without system prompt`);
  
  // For intermediate chunk summaries, use a basic instruction without the full system prompt
  const basicInstruction = `Summarize this part ${chunkNumber} of ${totalChunks} of a longer transcription. Focus on key points and main ideas.`;
  
  // Sending chat completion request to OpenAI with logging
  console.log(`Sending chat completion request to OpenAI for chunk ${chunkNumber}`);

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
          content: basicInstruction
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

  console.log(`Sending final combination request to OpenAI at ${new Date().toISOString()} with full system prompt`);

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
  transcription: string
): Promise<string> {
  console.log('Processing single summary, fetching system prompt...');
  
  // Fetch system prompt here for single summaries
  let systemPrompt;
  try {
    systemPrompt = await fetchSystemPrompt();
    console.log(`Successfully fetched system prompt of length: ${systemPrompt.length}`);
  } catch (error) {
    console.error('Error fetching system prompt for single summary:', error);
    console.log('Using default system prompt as fallback');
    systemPrompt = DEFAULT_SYSTEM_PROMPT;
  }
  
  console.log(`Transcription length: ${transcription.length} characters`);
  
  console.log(`Sending chat completion request to OpenAI for single summary with full system prompt`);
  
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
