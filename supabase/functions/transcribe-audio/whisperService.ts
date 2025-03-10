
// Handles interactions with OpenAI Whisper API
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

export interface WhisperResponse {
  text: string;
}

export async function transcribeWithWhisper(
  audioData: string,
  fileType: string
): Promise<WhisperResponse> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  // Create a blob from the Base64 data
  const binaryString = atob(audioData);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // Create form data for the OpenAI API request
  const formData = new FormData();
  formData.append('file', new Blob([bytes], { type: fileType }), 'audio.mp3');
  formData.append('model', 'whisper-1');
  formData.append('response_format', 'json');
  formData.append('language', 'en'); // Default to English for better accuracy
  
  // Enhanced parameters for better transcription quality
  formData.append('temperature', '0.0'); // Lower temperature for more focused output
  formData.append('prompt', 'This is a business meeting or lecture recording. The transcription should include proper paragraph breaks for different topics, and identify when different people are speaking. Please transcribe accurately including speaker transitions and maintain the natural flow of conversation.'); // Enhanced context

  console.log('Sending request to OpenAI Whisper API');

  const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: formData
  });

  if (!whisperResponse.ok) {
    const whisperError = await whisperResponse.text();
    console.error('OpenAI Whisper API error:', whisperError);
    throw new Error(`OpenAI Whisper API error: ${whisperError}`);
  }

  const result = await whisperResponse.json();
  console.log('Transcription successful, text length:', result.text.length);
  
  return result;
}
