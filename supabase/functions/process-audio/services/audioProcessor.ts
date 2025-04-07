
// Audio processing utilities for working with Whisper API

/**
 * Converts a base64 string to a Uint8Array
 * @param base64 Base64-encoded string
 * @returns Uint8Array containing the decoded data
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Creates a Blob from a Uint8Array with the specified MIME type
 * @param data Uint8Array containing the audio data
 * @param mimeType MIME type of the audio data
 * @returns Blob with the audio data
 */
export function createAudioBlob(data: Uint8Array, mimeType: string): Blob {
  return new Blob([data], { type: mimeType });
}

/**
 * Prepares FormData for the Whisper API request
 * @param audioBlob Blob containing the audio data
 * @returns FormData object ready to be sent to the Whisper API
 */
export function prepareWhisperFormData(audioBlob: Blob): FormData {
  const formData = new FormData();
  formData.append("file", audioBlob, "audio.webm");
  formData.append("model", "whisper-1");
  formData.append("response_format", "json");
  formData.append("language", "en");
  
  // Add language identification flag
  formData.append("language_detection", "true");
  
  return formData;
}
