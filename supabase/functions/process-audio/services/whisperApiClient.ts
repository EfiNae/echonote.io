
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
  
  let response;
  try {
    response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: formData,
    });
  } catch (fetchError) {
    console.error("Network error calling Whisper API:", fetchError);
    throw new Error(`Network error calling Whisper API: ${fetchError.message}`);
  }
  
  if (!response.ok) {
    let errorText;
    try {
      errorText = await response.text();
    } catch (e) {
      errorText = "Could not read error response";
    }
    
    console.error(`OpenAI API error (${response.status}):`, errorText);
    
    // Handle specific error cases
    if (response.status === 429) {
      throw new Error("OpenAI API rate limit exceeded. Please try again later.");
    } else if (response.status === 400) {
      // Check if the error is due to audio length
      if (errorText.includes("audio_duration_too_long") || errorText.includes("duration")) {
        throw new Error("Audio file is too long for the Whisper API. Please use a shorter recording.");
      } else if (errorText.includes("file_too_large")) {
        throw new Error("Audio file is too large for the Whisper API. Please use a smaller file or compress your audio.");
      } else {
        throw new Error(`Whisper API bad request: ${errorText}`);
      }
    } else if (response.status >= 500) {
      throw new Error("OpenAI service is currently experiencing issues. Please try again later.");
    }
    
    throw new Error(`Whisper API error: ${response.status} ${errorText}`);
  }
  
  let data;
  try {
    data = await response.json();
  } catch (parseError) {
    console.error("Error parsing Whisper API response:", parseError);
    throw new Error("Failed to parse Whisper API response");
  }
  
  if (!data.text) {
    console.error("Whisper API returned no text:", data);
    throw new Error("Whisper API returned empty transcription");
  }
  
  console.log("Whisper API response received successfully");
  
  return {
    text: data.text,
    language: data.language || "en"
  };
}
