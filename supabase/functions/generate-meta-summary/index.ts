
import { corsHeaders } from '../chat-completion/utils/corsHeaders.ts';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the request body
    const { summaries, title } = await req.json();
    
    if (!summaries || !Array.isArray(summaries) || summaries.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No summaries provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (summaries.length > 3) {
      return new Response(
        JSON.stringify({ error: 'Maximum 3 summaries allowed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract contents
    const contents = summaries.map((summary, index) => 
      `Summary ${index + 1} - ${summary.title}:\n${summary.content}`
    ).join('\n\n');

    // Create system prompt
    const systemPrompt = 
    `You are a Meta-Summary generator.
    You receive up to 3 individual summaries and must produce a concise, combined overview that captures the key points and relationships between them.
    Focus on identifying common themes, connections between ideas, and key insights when combining the summaries.
    Your output should be well-structured with headers, bullet points, and clear organization.
    The meta-summary should be comprehensive but focused, highlighting the most important aspects of each input summary.`;

    // Create user prompt
    const userPrompt = 
    `Based on the following summaries, create a comprehensive meta-summary titled "${title}":\n\n${contents}`;

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.5,
        max_tokens: 2000
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI API error:', error);
      throw new Error('Failed to generate meta-summary');
    }

    const data = await response.json();
    const metaSummary = data.choices[0].message.content;

    return new Response(
      JSON.stringify({ metaSummary }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
