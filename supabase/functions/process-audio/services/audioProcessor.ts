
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
    
    // Additional checks to help diagnose the issue
    try {
      // Test decode a very small sample to see if the problem is with a specific part
      const testSample = base64.substring(0, 100);
      atob(testSample);
      console.log('First 100 chars are valid base64');
      
      // Try to find where it's breaking
      let validLength = 100;
      const stepSize = 100;
      let lastValidSegment = testSample;
      
      while (validLength < base64.length) {
        try {
          const nextSegment = base64.substring(0, validLength + stepSize);
          atob(nextSegment);
          validLength += stepSize;
          lastValidSegment = nextSegment;
        } catch (e) {
          console.error(`Base64 string invalid around position ${validLength}-${validLength + stepSize}`);
          console.error(`Invalid segment: ${base64.substring(validLength, validLength + 20)}...`);
          break;
        }
      }
      
      throw new Error(`Base64 decoding failed after position ${validLength}. The data may be corrupted or truncated.`);
    } catch (diagError) {
      throw diagError;
    }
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
    
    // Basic pattern check (allowing for padding)
    if (!/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
      console.error('Base64 contains invalid characters');
      // Log some details about invalid characters
      const invalidChars = base64Data.match(/[^A-Za-z0-9+/=]/g);
      if (invalidChars) {
        console.error(`Invalid characters found: ${Array.from(new Set(invalidChars)).join(', ')}`);
        
        // Find the position of first invalid character
        const firstInvalid = base64Data.search(/[^A-Za-z0-9+/=]/);
        if (firstInvalid >= 0) {
          console.error(`First invalid character at position ${firstInvalid}: '${base64Data.charAt(firstInvalid)}'`);
          console.error(`Context: '${base64Data.substring(Math.max(0, firstInvalid - 10), firstInvalid)}[${base64Data.charAt(firstInvalid)}]${base64Data.substring(firstInvalid + 1, firstInvalid + 10)}'`);
        }
      }
      return false;
    }
    
    // Check padding validity
    const paddingLength = base64Data.indexOf('=') > -1 ? base64Data.length - base64Data.indexOf('=') : 0;
    if (paddingLength > 0 && paddingLength > 2) {
      console.error(`Invalid base64 padding: ${paddingLength} padding characters`);
      return false;
    }
    
    // Try to decode a small sample
    const sampleSize = Math.min(1000, base64Data.length);
    const sample = base64Data.substring(0, sampleSize);
    atob(sample);
    
    // If we're here, basic validation passed
    console.log('Base64 validation passed');
    return true;
  } catch (e) {
    console.error('Base64 validation error:', e);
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
  
  // Add optional parameters for better transcription quality
  formData.append("temperature", "0.0"); // Use lower temperature for more deterministic results
  formData.append("language", "en"); // Default to English if not specified
  
  return formData;
}

/**
 * Sanitizes base64 data to fix common issues
 * @param base64 The base64 string to sanitize
 * @returns A clean base64 string
 */
export function sanitizeBase64(base64: string): string {
  // Remove data URL prefix if present
  let cleanBase64 = base64.includes(',') ? base64.split(',')[1] : base64;
  
  // Remove any whitespace or newlines
  cleanBase64 = cleanBase64.replace(/\s/g, '');
  
  // Ensure valid base64 padding
  while (cleanBase64.length % 4 !== 0) {
    cleanBase64 += '=';
  }
  
  return cleanBase64;
}
