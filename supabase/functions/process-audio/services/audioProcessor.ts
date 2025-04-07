
// Specialized utility for processing audio data

/**
 * Converts a base64 string to a Uint8Array
 * @param base64 The base64 string to convert
 * @returns A Uint8Array containing the binary data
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
 * Creates a blob from binary audio data with the specified MIME type
 * @param audioData The binary audio data
 * @param mimeType The MIME type of the audio
 * @returns A Blob object containing the audio data
 */
export function createAudioBlob(audioData: Uint8Array, mimeType: string = "audio/webm"): Blob {
  return new Blob([audioData], { type: mimeType });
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
