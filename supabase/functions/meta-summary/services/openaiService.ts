
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from '../utils/corsHeaders.ts';

interface Note {
  id: string;
  title: string;
  summary?: string;
  content?: string;
}

export async function generateMetaSummary(systemPrompt: string, notes: Note[]): Promise<string> {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    throw new Error('Missing OpenAI API key in environment');
  }

  console.log(`Generating meta-summary for ${notes.length} notes`);

  // Prepare messages for OpenAI
  const messages = [
    { role: 'system', content: systemPrompt },
  ];

  // Add each note as a user message
  notes.forEach((note, index) => {
    const content = note.summary || note.content || '';
    messages.push({
      role: 'user',
      content: `Note ${index + 1} - ${note.title}:\n\n${content}`
    });
  });

  // Add a final user message to request the meta-summary
  messages.push({
    role: 'user',
    content: `Please create a meta-summary combining the key information and insights from the ${notes.length} notes above. Identify common themes, highlight contradictions if any, and organize the information effectively.`
  });

  // Call OpenAI API
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openAIKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: messages,
      stream: false,
    }),
  });

  if (!response.ok) {
    console.error('OpenAI API error:', response.status, response.statusText);
    const errorDetails = await response.text();
    console.error('OpenAI API error details:', errorDetails);
    throw new Error('Failed to call OpenAI API');
  }

  const responseData = await response.json();
  const output = responseData.choices[0].message.content;
  console.log('Successfully generated meta-summary');
  
  return output;
}
