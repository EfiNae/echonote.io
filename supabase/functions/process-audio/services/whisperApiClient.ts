
// Dedicated API client for OpenAI Whisper API interactions
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

/**
 * Calls the OpenAI Whisper API to transcribe audio
 * @param formData The form data containing the audio file and options
 * @returns Object containing the transcription text and detected language
 */
export async function callWhisperApi(formData: FormData): Promise<{ text: string; language: string }> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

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
  
  return {
    text: data.text,
    language: data.language || "en"
  };
}
