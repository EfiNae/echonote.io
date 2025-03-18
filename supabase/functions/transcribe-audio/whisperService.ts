
// Handles interactions with OpenAI Whisper API
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

export interface WhisperResponse {
  text: string;
  language?: string; // Add language field to capture detected language
}

export async function transcribeWithWhisper(
  audioData: string,
  fileType: string
): Promise<WhisperResponse> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    // Create a blob from the Base64 data - with better error handling
    const binaryString = atob(audioData.replace(/^data:.*?;base64,/, '').trim());
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Create form data for the OpenAI API request
    const formData = new FormData();
    formData.append('file', new Blob([bytes], { type: fileType }), 'audio.mp3');
    formData.append('model', 'whisper-1');
    formData.append('response_format', 'verbose_json'); // Use verbose_json to get language info
    // Do NOT append 'language' parameter to enable auto-detection
    formData.append('temperature', '0.0'); // Lower temperature for more focused output

    console.log('Sending request to OpenAI Whisper API for transcription with auto-language detection');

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
    const detectedLanguage = result.language || 'unknown';
    
    console.log(`Transcription successful, detected language: ${detectedLanguage}, text length: ${result.text.length}`);
    
    return {
      text: result.text,
      language: detectedLanguage
    };
  } catch (error) {
    console.error('Error in transcribeWithWhisper:', error);
    if (error.message.includes('Failed to decode base64')) {
      throw new Error('Invalid base64 encoding in audio data. Please check the format of the uploaded file.');
    }
    throw error;
  }
}
