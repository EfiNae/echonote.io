
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { createSummary } from "./summaryService.ts";
import { detectRTLText } from "./services/languageDetector.ts";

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
    console.log("Starting summary generation with GPT-4o-mini model");
    let summary;
    try {
      summary = await createSummary(transcription, language);
      console.log("Summary completed successfully", { summaryLength: summary.length });
    } catch (summaryError) {
      console.error("Error in summary generation:", summaryError);
      // Provide a basic fallback summary in case of error
      summary = `[תקציר לא הושלם בהצלחה. הסיבה: ${summaryError.message}]

**תמלול מלא:**
${transcription.substring(0, 500)}...`;
      console.log("Using fallback summary");
    }

    // Check if the text is RTL language (Hebrew, Arabic, etc.)
    // First, check based on language code
    const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
    let isRTL = rtlLanguages.includes(language);
    
    // Second, verify by content analysis (override language-based detection if needed)
    const transcriptionHasRTL = detectRTLText(transcription);
    const summaryHasRTL = detectRTLText(summary);
    
    // If either the transcription or summary has RTL content, mark as RTL
    if (transcriptionHasRTL || summaryHasRTL) {
      isRTL = true;
      console.log("RTL content detected in text, overriding isRTL flag to true");
    }
    
    console.log("RTL detection results:", {
      languageBasedRTL: rtlLanguages.includes(language),
      transcriptionHasRTL,
      summaryHasRTL,
      finalIsRTL: isRTL
    });
    
    return new Response(
      JSON.stringify({
        transcription,
        summary,
        language,
        isRTL,
        processingDetails: {
          transcriptionLength: transcription.length,
          summaryLength: summary.length,
          model: "gpt-4o-mini"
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
