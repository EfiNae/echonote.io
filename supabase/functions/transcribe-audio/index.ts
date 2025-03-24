
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { createSummary } from "./summaryService.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log("Transcribe audio function called");
    const requestBody = await req.json();
    
    const { audioData, userContext, fileType, originalMimeType } = requestBody;
    
    if (!audioData) {
      throw new Error('Missing audio data');
    }

    // Log file information
    console.log("Processing audio file:", {
      fileType: fileType,
      originalType: originalMimeType,
      dataLength: audioData.length,
      estimatedSizeMB: (audioData.length * 0.75 / 1024 / 1024).toFixed(2)
    });

    // Step 1: Transcribe audio using Whisper API
    console.log("Starting transcription with Whisper API");
    const transcription = await transcribeWithWhisper(audioData, fileType);
    console.log("Transcription completed", { transcriptionLength: transcription.length });
    
    // Step 2: Generate a summary using OpenAI
    console.log("Starting summary generation with user context:", { 
      userType: userContext?.userType,
      field: userContext?.field
    });
    const summary = await createSummary(transcription, userContext);
    console.log("Summary completed", { summaryLength: summary.length });

    return new Response(
      JSON.stringify({
        transcription,
        summary
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error in transcribe-audio function:", error.message);
    return new Response(
      JSON.stringify({ error: error.message || "An unknown error occurred" }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
})
