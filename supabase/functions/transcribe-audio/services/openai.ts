
/**
 * Transcribes audio using OpenAI's Whisper API
 * @param base64Audio Base64 encoded audio data
 * @param mimeType MIME type of the audio
 * @returns Transcription text
 */
export async function transcribeWithWhisper(base64Audio: string, mimeType: string): Promise<string> {
  // Prepare form data for OpenAI
  const formData = new FormData();
  const blob = new Blob([Uint8Array.from(atob(base64Audio), c => c.charCodeAt(0))], { type: mimeType });
  formData.append('file', blob, 'audio.mp3');
  formData.append('model', 'whisper-1');

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
    },
    body: formData
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('OpenAI Whisper API error:', error);
    throw new Error(`OpenAI Whisper API error: ${error}`);
  }

  const transcriptionResult = await response.json();
  
  if (!transcriptionResult.text) {
    throw new Error('No transcription received from OpenAI');
  }

  return transcriptionResult.text;
}

/**
 * Generates a summary using OpenAI's GPT model
 * @param systemPrompt Instructions for the model
 * @param transcription Text to summarize
 * @returns Generated summary
 */
export async function summarizeWithGPT(systemPrompt: string, transcription: string): Promise<string> {
  console.log('Sending chat completion request to OpenAI with the following structure:', {
    model: 'gpt-4o-mini',
    messageCount: 2,
    systemPromptLength: systemPrompt.length,
    transcriptionLength: transcription.length
  });

  const completion = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Please summarize this transcription:\n\n${transcription}` }
      ]
    })
  });

  if (!completion.ok) {
    const error = await completion.text();
    console.error('OpenAI API error (summary):', error);
    throw new Error(`OpenAI summary error: ${error}`);
  }

  const summaryResponse = await completion.json();
  console.log('Summary generated successfully:', {
    summaryLength: summaryResponse.choices[0].message.content.length,
    responseTokens: summaryResponse.usage?.total_tokens
  });

  return summaryResponse.choices[0].message.content;
}
