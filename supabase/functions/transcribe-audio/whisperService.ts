
// Handles interactions with OpenAI Whisper API
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
const MAX_AUDIO_DURATION_SECONDS = 14400; // 4 hours (Whisper API limit)
// Increased timeout for longer audio processing (10 minutes = 600000ms)
const WHISPER_API_TIMEOUT = 600000; 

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

  // Create a blob from the Base64 data
  const binaryString = atob(audioData);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // Log audio file size for debugging
  console.log(`Processing audio file with size: ${bytes.length} bytes (${(bytes.length / 1024 / 1024).toFixed(2)}MB)`);

  // Create form data for the OpenAI API request
  const formData = new FormData();
  formData.append('file', new Blob([bytes], { type: fileType }), 'audio.mp3');
  formData.append('model', 'whisper-1');
  formData.append('response_format', 'verbose_json'); // Use verbose_json to get language info
  // Do NOT append 'language' parameter to enable auto-detection
  formData.append('temperature', '0.0'); // Lower temperature for more focused output

  console.log(`Sending request to OpenAI Whisper API for transcription at ${new Date().toISOString()}`);
  console.log(`Using timeout of ${WHISPER_API_TIMEOUT/1000} seconds for longer audio files`);

  let timeout: number | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      reject(new Error(`Whisper API request timed out after ${WHISPER_API_TIMEOUT/60000} minutes. Your audio file may exceed the ${MAX_AUDIO_DURATION_SECONDS/60} minute maximum duration.`));
    }, WHISPER_API_TIMEOUT); // Increased timeout for longer audio files
  });

  try {
    const whisperPromise = fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: formData
    });

    // Add more detailed logging
    console.log(`Whisper API request sent at ${new Date().toISOString()}, awaiting response...`);
    
    // Race the fetch against the timeout
    const whisperResponse = await Promise.race([whisperPromise, timeoutPromise]);

    if (!whisperResponse.ok) {
      const errorText = await whisperResponse.text();
      console.error(`OpenAI Whisper API error at ${new Date().toISOString()}:`, errorText);
      
      // Try to parse error as JSON for better error reporting
      try {
        const errorJson = JSON.parse(errorText);
        const errorMessage = errorJson.error?.message || errorText;
        
        // Check for duration-related errors
        if (errorMessage.toLowerCase().includes('duration') || 
            errorMessage.toLowerCase().includes('too long') ||
            errorMessage.toLowerCase().includes('timed out')) {
          throw new Error(`Audio exceeds maximum duration of ${MAX_AUDIO_DURATION_SECONDS/60} minutes. Please upload a shorter recording.`);
        }
        
        throw new Error(`OpenAI Whisper API error: ${errorMessage}`);
      } catch (e) {
        // If can't parse as JSON, use the raw error text
        throw new Error(`OpenAI Whisper API error: ${errorText}`);
      }
    }

    console.log(`Whisper API response received at ${new Date().toISOString()}, processing JSON...`);

    const result = await whisperResponse.json();
    const detectedLanguage = result.language || 'unknown';
    
    console.log(`Transcription successful at ${new Date().toISOString()}, detected language: ${detectedLanguage}, text length: ${result.text.length}`);
    
    return {
      text: result.text,
      language: detectedLanguage
    };
  } catch (error) {
    console.error(`Error in transcribeWithWhisper at ${new Date().toISOString()}:`, error);
    throw error;
  } finally {
    // Clear timeout to prevent memory leaks
    if (timeout) clearTimeout(timeout);
    console.log(`Whisper transcription process completed at ${new Date().toISOString()}`);
  }
}
