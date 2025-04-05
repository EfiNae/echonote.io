
/**
 * Converts a base64 string to a Uint8Array
 * @param base64 The base64 string to convert
 * @returns Uint8Array representation of the data
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  return bytes;
}

/**
 * Creates a Blob from binary audio data
 * @param audioData The binary audio data
 * @param mimeType The MIME type of the audio
 * @returns A Blob containing the audio data
 */
export function createAudioBlob(audioData: Uint8Array, mimeType: string): Blob {
  return new Blob([audioData], { type: mimeType });
}

/**
 * Prepares FormData for the Whisper API request
 * @param audioBlob The audio data as a Blob
 * @returns FormData object ready for the API request
 */
export function prepareWhisperFormData(audioBlob: Blob): FormData {
  const formData = new FormData();
  formData.append("file", audioBlob, "audio.webm");
  formData.append("model", "whisper-1");
  formData.append("response_format", "json");
  
  return formData;
}
