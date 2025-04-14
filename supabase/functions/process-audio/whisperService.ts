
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
    
    // More aggressive memory management - process in smaller pieces if possible
    // Implement progressive string processing to reduce peak memory usage
    let audioData: Uint8Array;
    
    // For very large base64 strings, process in segments to reduce peak memory
    if (audioBase64.length > 1000000) { // For strings larger than ~1MB
      console.log("Large base64 string detected, processing in segments");
      
      // Process the string in segments to avoid large memory allocations
      const chunkSize = 500000; // ~500KB chunks
      const totalLength = audioBase64.length;
      const binaryChunks: Uint8Array[] = [];
      
      for (let i = 0; i < totalLength; i += chunkSize) {
        const chunk = audioBase64.substring(i, Math.min(i + chunkSize, totalLength));
        const binaryChunk = base64ToUint8Array(chunk);
        binaryChunks.push(binaryChunk);
        
        // Force garbage collection between chunks
        // @ts-ignore: Clearing for memory management
        chunk = null;
        
        // Add a small delay to allow for garbage collection
        await new Promise(resolve => setTimeout(resolve, 10));
      }
      
      // Combine the chunks
      let totalLength2 = 0;
      binaryChunks.forEach(chunk => totalLength2 += chunk.length);
      
      audioData = new Uint8Array(totalLength2);
      let offset = 0;
      binaryChunks.forEach(chunk => {
        audioData.set(chunk, offset);
        offset += chunk.length;
        // @ts-ignore: Clearing for memory management
        chunk = null;
      });
      
      // Clear the chunks array
      // @ts-ignore: Clearing for memory management
      binaryChunks.length = 0;
    } else {
      // For smaller strings, process normally
      audioData = base64ToUint8Array(audioBase64);
    }
    
    // Free up memory from the original base64 data immediately
    // @ts-ignore: Clearing for memory management
    audioBase64 = null;
    
    // Log memory after base64 conversion
    const memAfterConversion = Deno.memoryUsage();
    console.log(`Memory after base64 conversion: RSS=${Math.round(memAfterConversion.rss/1024/1024)}MB, Heap=${Math.round(memAfterConversion.heapUsed/1024/1024)}/${Math.round(memAfterConversion.heapTotal/1024/1024)}MB`);
    
    // Create a blob from the audio data with the correct MIME type
    const blob = createAudioBlob(audioData, mimeType);
    
    // Clear the audioData to free memory
    // @ts-ignore: Clearing for memory management
    audioData = null;
    
    // Prepare the form data for the API request
    const formData = prepareWhisperFormData(blob);
    
    // Clear blob reference to help garbage collection
    // @ts-ignore: Clearing for memory management
    blob = null;
    
    // Log memory before API call
    const memBeforeAPI = Deno.memoryUsage();
    console.log(`Memory before API call: RSS=${Math.round(memBeforeAPI.rss/1024/1024)}MB, Heap=${Math.round(memBeforeAPI.heapUsed/1024/1024)}/${Math.round(memBeforeAPI.heapTotal/1024/1024)}MB`);
    
    // Call the Whisper API with retry logic
    const maxRetries = 3; // Increased from 2 to 3
    let retries = 0;
    let result;
    
    while (retries <= maxRetries) {
      try {
        if (retries > 0) {
          console.log(`Retry #${retries} for Whisper API call`);
          await new Promise(resolve => setTimeout(resolve, 2000)); // Increased delay for retries
        }
        
        result = await callWhisperApi(formData);
        break; // Success, exit the loop
      } catch (apiError) {
        console.error(`Whisper API error (attempt ${retries + 1}/${maxRetries + 1}):`, apiError);
        retries++;
        
        // Force garbage collection between retries
        // @ts-ignore: Runtime forced GC if available
        if (typeof Deno !== 'undefined' && Deno.gc) Deno.gc();
        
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
