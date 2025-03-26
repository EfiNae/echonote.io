
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { createSummary } from "./summaryService.ts";
import { detectRTLText, detectHebrewText } from "./services/languageDetector.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Max size that we can process without chunking (6MB)
const MAX_DIRECT_PROCESS_SIZE = 6 * 1024 * 1024;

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

    // Calculate estimated size
    const estimatedSizeMB = (audioData.length * 0.75 / 1024 / 1024).toFixed(2);
    const estimatedBytes = audioData.length * 0.75;

    // Log file information
    console.log("Processing audio file:", {
      fileType: fileType,
      originalType: originalMimeType,
      dataLength: audioData.length,
      estimatedSizeMB: estimatedSizeMB,
      hasUserContext: !!userContext
    });

    // Check file size - if too large, return an error suggesting the convert-audio function
    if (estimatedBytes > MAX_DIRECT_PROCESS_SIZE) {
      return new Response(
        JSON.stringify({
          error: "File too large for direct processing",
          message: "Please use the convert-audio function for files larger than 6MB"
        }),
        { 
          status: 413, // Payload Too Large
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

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

    // Check for Hebrew content DIRECTLY in the text content
    const transcriptionHasHebrew = detectHebrewText(transcription);
    const summaryHasHebrew = detectHebrewText(summary);
    
    // Check for general RTL content as a fallback
    const transcriptionHasRTL = detectRTLText(transcription);
    const summaryHasRTL = detectRTLText(summary);
    
    // Determine language and RTL status based on content analysis
    let finalLanguage = language;
    let isRTL = false;
    
    // Hebrew detection takes highest priority
    if (transcriptionHasHebrew || summaryHasHebrew) {
      finalLanguage = 'he';
      isRTL = true;
      console.log("Hebrew content detected! Setting language to 'he' and isRTL to true");
    } 
    // General RTL detection is second priority
    else if (transcriptionHasRTL || summaryHasRTL) {
      // If it's RTL but not Hebrew, it's likely Arabic
      finalLanguage = language === 'ar' ? 'ar' : 'ar'; // Default to Arabic for RTL content
      isRTL = true;
      console.log("RTL content detected! Setting isRTL to true");
    }
    // Fallback: Check based on language code
    else {
      const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
      isRTL = rtlLanguages.includes(language);
    }
    
    console.log("Final language detection results:", {
      originalLanguage: language,
      finalLanguage,
      transcriptionHasHebrew,
      summaryHasHebrew,
      transcriptionHasRTL,
      summaryHasRTL,
      finalIsRTL: isRTL
    });
    
    return new Response(
      JSON.stringify({
        transcription,
        summary,
        language: finalLanguage,
        is_rtl: isRTL,
        processingDetails: {
          transcriptionLength: transcription.length,
          summaryLength: summary.length,
          model: "gpt-4o-mini",
          rtlDetection: {
            transcriptionHasHebrew,
            summaryHasHebrew,
            transcriptionHasRTL,
            summaryHasRTL
          }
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
