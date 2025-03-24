
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

// Base64 to Uint8Array converter
function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function transcribeWithWhisper(audioBase64: string, mimeType: string = "audio/webm"): Promise<{ text: string; language: string }> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  try {
    console.log("Converting base64 to binary data");
    const audioData = base64ToUint8Array(audioBase64);
    
    // Create a blob from the audio data with the correct MIME type
    const blob = new Blob([audioData], { type: mimeType });
    
    // Create a FormData object for the API request
    const formData = new FormData();
    formData.append("file", blob, "audio.webm");
    formData.append("model", "whisper-1");
    formData.append("response_format", "verbose_json");
    
    console.log("Sending request to OpenAI Whisper API");
    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: formData,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", errorText);
      throw new Error(`Whisper API error: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    console.log("Whisper API response received successfully");
    
    // Enhanced language detection logging
    const detectedLanguage = data.language || "en";
    console.log(`Detected language code: ${detectedLanguage}`);
    
    // Check if text looks like it's in a different language than detected
    const firstFewChars = data.text.substring(0, 50);
    console.log(`Text sample: ${firstFewChars}`);
    
    // Detect Hebrew or Arabic characters
    const hebrewArabicRegex = /[\u0590-\u05FF\u0600-\u06FF]/;
    if (hebrewArabicRegex.test(firstFewChars) && detectedLanguage === "en") {
      console.warn("WARNING: Text contains Hebrew/Arabic characters but language was detected as English");
      // Try to determine if it's Hebrew (more likely with our use case)
      if (/[\u0590-\u05FF]/.test(firstFewChars)) {
        console.log("Overriding detected language to Hebrew (he)");
        return {
          text: data.text,
          language: "he"
        };
      }
    }
    
    return {
      text: data.text,
      language: detectedLanguage
    };
  } catch (error) {
    console.error("Error in whisperService:", error);
    throw new Error(`Error transcribing audio: ${error.message}`);
  }
}
