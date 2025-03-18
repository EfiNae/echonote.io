
// Handles interactions with OpenAI Whisper API
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

export interface WhisperResponse {
  text: string;
  language?: string; // Add language field to capture detected language
}

/**
 * Validates if a string is properly base64 encoded
 */
function isValidBase64(str: string): boolean {
  // Check if string length is a multiple of 4 (required for valid base64)
  if (str.length % 4 !== 0) {
    return false;
  }
  
  // Check if string contains only valid base64 characters
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(str)) {
    return false;
  }
  
  try {
    // Try to decode a small sample first
    const testSample = str.substring(0, Math.min(100, str.length));
    atob(testSample);
    
    // Also test the end of the string to catch truncation issues
    if (str.length > 200) {
      const endSample = str.substring(str.length - 100);
      atob(endSample);
    }
    
    return true;
  } catch (e) {
    console.error('Base64 validation error:', e);
    return false;
  }
}

/**
 * Safely decodes base64 data with error handling and chunking for large strings
 */
function safeBase64Decode(data: string): Uint8Array {
  try {
    // Clean the base64 string by removing any data URL prefix and whitespace
    const cleanedData = data.replace(/^data:.*?;base64,/, '').trim();
    
    // Validate the base64 string
    if (!isValidBase64(cleanedData)) {
      throw new Error('Invalid base64 encoding in audio data');
    }
    
    // For large strings, decode in chunks to prevent memory issues
    const CHUNK_SIZE = 8192; // Process in 8KB chunks
    const chunks: Uint8Array[] = [];
    
    // Process base64 string in chunks
    for (let i = 0; i < cleanedData.length; i += CHUNK_SIZE) {
      // Make sure to keep chunks as multiples of 4 characters for valid base64
      const end = Math.min(i + CHUNK_SIZE - (i + CHUNK_SIZE) % 4, cleanedData.length);
      const chunk = cleanedData.substring(i, end);
      
      if (chunk.length === 0) continue;
      
      // Decode the chunk
      try {
        const binaryChunk = atob(chunk);
        const bytes = new Uint8Array(binaryChunk.length);
        for (let j = 0; j < binaryChunk.length; j++) {
          bytes[j] = binaryChunk.charCodeAt(j);
        }
        chunks.push(bytes);
      } catch (e) {
        console.error(`Error decoding chunk at position ${i}:`, e);
        throw new Error(`Invalid base64 at position ${i}`);
      }
    }
    
    // Combine all chunks into a single Uint8Array
    const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    return result;
  } catch (error) {
    console.error('Base64 decoding error:', error);
    throw new Error('Invalid base64 encoding in audio data. Please check the format of the uploaded file.');
  }
}

export async function transcribeWithWhisper(
  audioData: string,
  fileType: string
): Promise<WhisperResponse> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    console.log(`Processing audio data, type: ${fileType}, data length: ${audioData.length}`);
    
    // First, safely decode the base64 data
    const bytes = safeBase64Decode(audioData);
    console.log(`Successfully decoded ${bytes.length} bytes from base64 data`);

    // Create form data for the OpenAI API request
    const formData = new FormData();
    formData.append('file', new Blob([bytes], { type: fileType }), 'audio.mp3');
    formData.append('model', 'whisper-1');
    formData.append('response_format', 'verbose_json'); // Use verbose_json to get language info
    // Do NOT append 'language' parameter to enable auto-detection
    formData.append('temperature', '0.0'); // Lower temperature for more focused output

    console.log('Sending request to OpenAI Whisper API for transcription with auto-language detection');

    // First check if the API key is valid with a basic check
    if (!OPENAI_API_KEY || !OPENAI_API_KEY.startsWith('sk-')) {
      throw new Error('OpenAI API key is missing or invalid');
    }

    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: formData
    });

    if (!whisperResponse.ok) {
      // Extract more detailed error information
      let errorDetails = 'Unknown error';
      try {
        const errorJson = await whisperResponse.json();
        errorDetails = JSON.stringify(errorJson);
      } catch {
        errorDetails = await whisperResponse.text();
      }
      
      console.error(`OpenAI Whisper API error (${whisperResponse.status}):`, errorDetails);
      throw new Error(`OpenAI Whisper API error (${whisperResponse.status}): ${errorDetails}`);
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
    throw error;
  }
}
