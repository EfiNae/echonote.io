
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

  // Prepare the system prompt for summarization
  const systemPrompt = userContext 
    ? `You are an AI note-taking assistant designed to help ${userContext.userType === 'student' ? 'students' : 'professionals'} in the field of ${userContext.field || 'their work'}. 
      Your task is to provide a clear, well-structured summary of the following transcription.
      Focus specifically on ${topicsText || 'the main topics'}.
      Format your summary with proper headings, bullet points, and paragraphs.
      Include all key information, dates, numbers, and action items mentioned.`
    : `You are an AI note-taking assistant. Summarize the following transcription into clear, well-structured notes.
      Format with proper headings, bullet points, and paragraphs.
      Include all key information, dates, numbers, and action items mentioned.`;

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
  
  const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo-16k',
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
  const finalChatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo-16k',
      messages: [
        {
          role: "system",
          content: `${systemPrompt}\n\nYou have been given summaries from different parts of a longer transcription. Combine these into a cohesive, well-structured final summary with no redundancy.`
        },
        {
          role: "user", 
          content: combinedSummary
        }
      ],
      temperature: 0.5,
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
  
  const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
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
      max_tokens: 2000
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
