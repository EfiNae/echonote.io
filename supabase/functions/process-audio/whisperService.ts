
// Main whisper service that orchestrates the transcription process
import { base64ToUint8Array, createAudioBlob, prepareWhisperFormData, isValidBase64 } from "./services/audioProcessor.ts";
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
    // First validate the base64 data
    if (!isValidBase64(audioBase64)) {
      console.error("Invalid base64 data provided to whisperService");
      console.error("Base64 sample (first 50 chars):", audioBase64.substring(0, 50) + "...");
      throw new Error("Invalid base64 data format");
    }
    
    console.log("Converting base64 to binary data");
    const audioData = base64ToUint8Array(audioBase64);
    
    // Log some info about the converted data
    console.log(`Converted base64 to binary data: ${audioData.length} bytes`);
    
    // Create a blob from the audio data with the correct MIME type
    const blob = createAudioBlob(audioData, mimeType);
    console.log(`Created audio blob with MIME type: ${mimeType}, size: ${blob.size} bytes`);
    
    // Prepare the form data for the API request
    const formData = prepareWhisperFormData(blob);
    
    // Call the Whisper API with retry mechanism
    let attempts = 0;
    const maxAttempts = 3;
    let lastError;
    
    while (attempts < maxAttempts) {
      try {
        console.log(`Attempt ${attempts + 1}/${maxAttempts} to call Whisper API`);
        const { text, language } = await callWhisperApi(formData);
        console.log(`Received transcription from Whisper API: ${text.length} characters, language: ${language}`);
        
        // Validate language detection with the text content
        const firstFewChars = text.substring(0, 50);
        const validatedLanguage = validateLanguageDetection(language, firstFewChars);
        
        return {
          text,
          language: validatedLanguage
        };
      } catch (error) {
        lastError = error;
        console.error(`Whisper API attempt ${attempts + 1} failed:`, error);
        attempts++;
        
        // Add exponential backoff between retries
        if (attempts < maxAttempts) {
          const backoffMs = Math.pow(2, attempts) * 1000;
          console.log(`Retrying in ${backoffMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
    }
    
    // If we've reached here, all attempts failed
    throw lastError || new Error("All attempts to call Whisper API failed");
  } catch (error) {
    console.error("Error in whisperService:", error);
    throw new Error(`Error transcribing audio: ${error.message}`);
  }
}
