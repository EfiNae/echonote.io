
// Main whisper service that orchestrates the transcription process
import { base64ToUint8Array, createAudioBlob, prepareWhisperFormData } from "./services/audioProcessor.ts";
import { validateLanguageDetection } from "./services/languageDetector.ts";
import { callWhisperApi } from "./services/whisperApiClient.ts";

/**
 * Transcribes audio data using the OpenAI Whisper API
 * @param audioBase64 Base64-encoded audio data
 * @param mimeType MIME type of the audio data
 * @returns Object containing the transcription text and detected language
 */
export async function transcribeWithWhisper(audioBase64: string, mimeType: string = "audio/webm"): Promise<{ text: string; language: string }> {
  try {
    console.log("Converting base64 to binary data");
    const audioData = base64ToUint8Array(audioBase64);
    
    // Create a blob from the audio data with the correct MIME type
    const blob = createAudioBlob(audioData, mimeType);
    
    // Prepare the form data for the API request
    const formData = prepareWhisperFormData(blob);
    
    // Call the Whisper API
    const { text, language } = await callWhisperApi(formData);
    
    // Validate language detection with the text content
    const firstFewChars = text.substring(0, 50);
    const validatedLanguage = validateLanguageDetection(language, firstFewChars);
    
    return {
      text,
      language: validatedLanguage
    };
  } catch (error) {
    console.error("Error in whisperService:", error);
    throw new Error(`Error transcribing audio: ${error.message}`);
  }
}
