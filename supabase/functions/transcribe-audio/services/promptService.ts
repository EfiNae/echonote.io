
// Handles fetching and managing system prompts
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

export async function fetchSystemPrompt(): Promise<string> {
  console.log('Connecting to Supabase to fetch system prompt...');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  if (!supabaseUrl || !supabaseKey) {
    console.error('Supabase credentials not configured');
    throw new Error('Supabase credentials not configured');
  }

  // Fixing the query to use id instead of name
  console.log('Making API request to fetch system prompt with ID "summarization"...');
  let response;
  try {
    response = await fetch(`${supabaseUrl}/rest/v1/system_prompts?id=eq.summarization`, {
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
    console.error(`Failed to fetch system prompt (status: ${response.status}):`, errorText);
    throw new Error(`Failed to fetch system prompt: ${response.status} ${response.statusText}`);
  }

  let prompts;
  try {
    prompts = await response.json();
    console.log('Received prompt data:', JSON.stringify(prompts).substring(0, 200) + '...');
  } catch (error) {
    console.error('Error parsing system prompt response:', error);
    throw new Error(`Error parsing system prompt response: ${error.message}`);
  }
  
  if (!prompts || prompts.length === 0) {
    console.error('No system prompt found with ID "summarization"');
    throw new Error('System prompt with ID "summarization" not found in database');
  }

  const prompt = prompts[0].content;
  console.log(`Found system prompt with ID: ${prompts[0].id}, content length: ${prompt.length}`);
  return prompt;
}

export function getDefaultSystemPrompt(): string {
  console.log('Using default system prompt as fallback');
  return DEFAULT_SYSTEM_PROMPT;
}

export function getChunkProcessingPrompt(chunkNumber: number, totalChunks: number): string {
  return `Summarize this part ${chunkNumber} of ${totalChunks} of a longer transcription. Focus on key points and main ideas.`;
}

export function getFinalCombinationPrompt(systemPrompt: string): string {
  return `${systemPrompt}\n\nYou have been given summaries from different parts of a longer transcription. Your task is to:
1. Combine these into one cohesive, well-structured final summary
2. Eliminate any redundancy or repetition
3. Ensure all major topics and decisions are included
4. Organize content under descriptive headings that reflect the actual discussion
5. Highlight action items and key decisions`;
}
