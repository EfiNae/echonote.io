
// Specialized utility for processing audio data

/**
 * Converts a base64 string to a Uint8Array
 * @param base64 The base64 string to convert
 * @returns A Uint8Array containing the binary data
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  try {
    // Make sure the base64 string is valid
    // Remove any potential URL data prefix (e.g., "data:audio/webm;base64,")
    const cleanBase64 = base64.includes(',') ? base64.split(',')[1] : base64;
    
    // Ensure base64 string has valid padding
    let paddedBase64 = cleanBase64;
    while (paddedBase64.length % 4 !== 0) {
      paddedBase64 += '=';
    }
    
    // Convert to binary
    const binaryString = atob(paddedBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    return bytes;
  } catch (error) {
    console.error('Base64 decoding error:', error);
    console.error('Base64 string sample (first 100 chars):', base64.substring(0, 100) + '...');
    console.error('Base64 string length:', base64.length);
    throw new Error(`Failed to decode base64: ${error.message}`);
  }
}

/**
 * Creates a blob from binary audio data with the specified MIME type
 * @param audioData The binary audio data
 * @param mimeType The MIME type of the audio
 * @returns A Blob object containing the audio data
 */
export function createAudioBlob(audioData: Uint8Array, mimeType: string = "audio/webm"): Blob {
  return new Blob([audioData], { type: mimeType });
}

/**
 * Validates that a string is valid base64
 * @param str The string to validate
 * @returns Whether the string is valid base64
 */
export function isValidBase64(str: string): boolean {
  try {
    // If it's a data URL, extract the base64 part
    const base64Data = str.includes(',') ? str.split(',')[1] : str;
    
    // Check if the string matches the base64 pattern
    if (!/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
      return false;
    }
    
    // Try to decode a small sample
    const sampleSize = Math.min(1000, base64Data.length);
    const sample = base64Data.substring(0, sampleSize);
    atob(sample);
    
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Prepares a FormData object with the audio file for the Whisper API
 * @param audioBlob The audio blob to include in the form
 * @param model The Whisper model to use
 * @param responseFormat The desired response format
 * @returns A FormData object ready to be sent to the Whisper API
 */
export function prepareWhisperFormData(
  audioBlob: Blob, 
  model: string = "whisper-1", 
  responseFormat: string = "verbose_json"
): FormData {
  const formData = new FormData();
  formData.append("file", audioBlob, "audio.webm");
  formData.append("model", model);
  formData.append("response_format", responseFormat);
  return formData;
}
