
// Handles getting summaries from OpenAI Chat API
const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

interface UserContext {
  userType?: string;
  field?: string;
  topics?: string[] | string;
  ai_preferences?: Record<string, unknown>;
}

export async function generateSummary(
  transcription: string,
  userContext: UserContext | null,
  maxChunkLength = 14000
): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  // Process topics correctly whether it's a string or an array
  let topicsText = '';
  if (userContext?.topics) {
    if (Array.isArray(userContext.topics)) {
      topicsText = userContext.topics.join(', ');
    } else if (typeof userContext.topics === 'string') {
      topicsText = userContext.topics;
    }
  }

  // Enhanced system prompt with better guidance for natural summarization
  const systemPrompt = `You are an expert note-taking assistant designed to help ${userContext?.userType === 'student' ? 'students' : 'professionals'} in the field of ${userContext?.field || 'their work'}.

Your task is to create a clear, well-structured summary of the following meeting or lecture transcription.

Key guidelines:
1. Identify and organize the ACTUAL topics discussed in the transcription - do NOT force categorization into predefined topics.
2. Extract the most important information, decisions, action items, and key points.
3. Only mention topics that are genuinely present in the discussion.
4. Format with proper headings, bullet points, and numbered lists for clarity.
5. Maintain the original tone and terminology used in the meeting.
${topicsText ? `6. Pay special attention to these topics if they appear: ${topicsText}` : ''}

Your summary should be comprehensive yet concise, capturing all essential information while eliminating redundancy.`;

  if (transcription.length > maxChunkLength) {
    return await processSummaryInChunks(transcription, systemPrompt, maxChunkLength);
  }

  return await getSingleSummary(transcription, systemPrompt);
}

async function processSummaryInChunks(
  transcription: string,
  systemPrompt: string,
  maxChunkLength: number
): Promise<string> {
  console.log('Transcription is long, processing in chunks');
  
  // Process in chunks with overlap
  const chunks = [];
  let startIndex = 0;
  
  while (startIndex < transcription.length) {
    const endIndex = Math.min(startIndex + maxChunkLength, transcription.length);
    chunks.push(transcription.substring(startIndex, endIndex));
    startIndex += maxChunkLength - 500; // Overlap by 500 chars to maintain context
  }
  
  const chunkSummaries = await Promise.all(
    chunks.map((chunk, i) => getChunkSummary(chunk, systemPrompt, i + 1, chunks.length))
  );

  // If we have multiple summaries, combine them
  if (chunkSummaries.length > 1) {
    console.log('Combining multiple chunk summaries');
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
  console.log(`Processing chunk ${chunkNumber}/${totalChunks}`);
  
  // Sending chat completion request to OpenAI with logging
  console.log(`Sending chat completion request to OpenAI with the following structure: ${JSON.stringify({
    model: "gpt-4o-mini",
    messageCount: 2,
    systemPromptLength: systemPrompt.length,
    transcriptionLength: chunk.length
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
          content: `${systemPrompt}\n\nThis is part ${chunkNumber} of ${totalChunks} of a longer transcription.`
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
  return result.choices[0].message.content;
}

async function getFinalSummary(
  combinedSummary: string,
  systemPrompt: string
): Promise<string> {
  console.log(`Sending final summary request to OpenAI`);

  const finalPrompt = `${systemPrompt}\n\nYou have been given summaries from different parts of a longer transcription. Your task is to:
1. Combine these into one cohesive, well-structured final summary
2. Eliminate any redundancy or repetition
3. Ensure all major topics and decisions are included
4. Organize content under descriptive headings that reflect the actual discussion
5. Highlight action items and key decisions`;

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
  return finalResult.choices[0].message.content;
}

async function getSingleSummary(
  transcription: string,
  systemPrompt: string
): Promise<string> {
  console.log('Processing transcription in a single request');
  
  // Improved logging for debugging
  console.log(`Sending chat completion request to OpenAI with the following structure: ${JSON.stringify({
    model: "gpt-4o-mini",
    messageCount: 2,
    systemPromptLength: systemPrompt.length,
    transcriptionLength: transcription.length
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
  return result.choices[0].message.content;
}
