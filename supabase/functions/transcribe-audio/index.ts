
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
    
    const { audioData, fileType, originalMimeType, userContext } = requestBody;
    
    if (!audioData) {
      throw new Error('Missing audio data');
    }

    // Log file information
    console.log("Processing audio file:", {
      fileType: fileType,
      originalType: originalMimeType,
      dataLength: audioData.length,
      estimatedSizeMB: (audioData.length * 0.75 / 1024 / 1024).toFixed(2),
      hasUserContext: !!userContext
    });

    // Step 1: Transcribe audio using Whisper API
    console.log("Starting transcription with Whisper API");
    const { text: transcription, language } = await transcribeWithWhisper(audioData, fileType);
    console.log("Transcription completed", { 
      transcriptionLength: transcription.length,
      detectedLanguage: language
    });
    
    // Step 2: Generate a summary using OpenAI with the system prompt from database
    console.log("Starting summary generation");
    const summary = await createSummary(transcription, language);
    console.log("Summary completed", { summaryLength: summary.length });

    // Check if the text is RTL language (Hebrew, Arabic, etc.)
    const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
    const isRTL = rtlLanguages.includes(language);
    
    // Check if the response appears to be truncated
    const potentiallyTruncated = 
      !summary.endsWith('.') && 
      !summary.endsWith('!') && 
      !summary.endsWith('?') &&
      !summary.includes("This summary may be incomplete");
    
    if (potentiallyTruncated) {
      console.warn("Warning: Response appears to be truncated");
    }

    return new Response(
      JSON.stringify({
        transcription,
        summary,
        language,
        isRTL,
        processingDetails: {
          transcriptionLength: transcription.length,
          summaryLength: summary.length,
          potentiallyTruncated: potentiallyTruncated
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error in transcribe-audio function:", error.message);
    return new Response(
      JSON.stringify({ 
        error: error.message || "An unknown error occurred",
        errorDetails: {
          stack: error.stack,
          name: error.name
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
})
