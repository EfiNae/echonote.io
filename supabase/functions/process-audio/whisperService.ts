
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
    // Log memory stats before processing
    const memBefore = Deno.memoryUsage();
    console.log(`Memory before Whisper processing: RSS=${Math.round(memBefore.rss/1024/1024)}MB, Heap=${Math.round(memBefore.heapUsed/1024/1024)}/${Math.round(memBefore.heapTotal/1024/1024)}MB`);

    console.log("Converting base64 to binary data");
    const audioData = base64ToUint8Array(audioBase64);
    
    // Free up memory from the original base64 data
    // @ts-ignore: Clearing for memory management
    audioBase64 = null;
    
    // Create a blob from the audio data with the correct MIME type
    const blob = createAudioBlob(audioData, mimeType);
    
    // Prepare the form data for the API request
    const formData = prepareWhisperFormData(blob);
    
    // Log info about the request
    console.log(`Calling Whisper API with ${Math.round(audioData.length/1024)}KB of audio data`);
    
    // Call the Whisper API with retry logic
    const maxRetries = 2;
    let retries = 0;
    let result;
    
    while (retries <= maxRetries) {
      try {
        if (retries > 0) {
          console.log(`Retry #${retries} for Whisper API call`);
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
        
        result = await callWhisperApi(formData);
        break; // Success, exit the loop
      } catch (apiError) {
        console.error(`Whisper API error (attempt ${retries + 1}/${maxRetries + 1}):`, apiError);
        retries++;
        
        if (retries > maxRetries) {
          throw apiError; // Re-throw if all retries failed
        }
      }
    }
    
    if (!result) {
      throw new Error("Failed to get response from Whisper API after retries");
    }
    
    const { text, language } = result;
    
    // Log memory stats after processing
    const memAfter = Deno.memoryUsage();
    console.log(`Memory after Whisper processing: RSS=${Math.round(memAfter.rss/1024/1024)}MB, Heap=${Math.round(memAfter.heapUsed/1024/1024)}/${Math.round(memAfter.heapTotal/1024/1024)}MB`);
    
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
