
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { createSummaryWithTitle } from "./summaryService.ts";
import { detectRTLText, detectHebrewText } from "./services/languageDetector.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Set maximum allowed payload size (in bytes) - increased to 60MB
const MAX_PAYLOAD_SIZE = 60 * 1024 * 1024; // CHANGE 3: Increased from 40MB to 60MB

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log("Transcribe audio function called");
    
    // Check content length early if available
    const contentLength = req.headers.get('content-length');
    if (contentLength && parseInt(contentLength) > MAX_PAYLOAD_SIZE) {
      console.error(`Payload too large: ${parseInt(contentLength) / (1024 * 1024).toFixed(2)}MB exceeds ${MAX_PAYLOAD_SIZE / (1024 * 1024)}MB limit`);
      return new Response(
        JSON.stringify({ 
          error: `Payload too large. Maximum size is ${MAX_PAYLOAD_SIZE / (1024 * 1024)}MB.`,
          code: 'payload_too_large'
        }),
        { 
          status: 413, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    const requestBody = await req.json();
    
    const { audioData, fileType, originalMimeType, userContext } = requestBody;
    
    if (!audioData) {
      throw new Error('Missing audio data');
    }

    // Check audio data size after parsing
    if (audioData.length * 0.75 > MAX_PAYLOAD_SIZE) { // base64 is ~4/3 the size of binary
      console.error(`Audio data too large: ${(audioData.length * 0.75 / (1024 * 1024)).toFixed(2)}MB exceeds ${MAX_PAYLOAD_SIZE / (1024 * 1024)}MB limit`);
      return new Response(
        JSON.stringify({ 
          error: `Audio data too large. Maximum size is ${MAX_PAYLOAD_SIZE / (1024 * 1024)}MB after base64 encoding.`,
          code: 'payload_too_large'
        }),
        { 
          status: 413, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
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
    try {
      const { text: transcription, language } = await transcribeWithWhisper(audioData, fileType);
      console.log("Transcription completed", { 
        transcriptionLength: transcription.length,
        detectedLanguage: language
      });
      
      // Step 2: Generate a summary AND title using OpenAI with the system prompt from database
      console.log("Starting summary and title generation with GPT-4o-mini model");
      let summary, title;
      try {
        const result = await createSummaryWithTitle(transcription, language);
        summary = result.summary;
        title = result.title;
        console.log("Summary and title completed successfully", { 
          summaryLength: summary.length,
          title: title
        });
      } catch (summaryError) {
        console.error("Error in summary generation:", summaryError);
        // Provide a basic fallback summary in case of error
        summary = `[Summary could not be completed. Reason: ${summaryError.message}]

**Full Transcription:**
${transcription.substring(0, 500)}...`;
        title = `Meeting Note ${new Date().toLocaleString()}`;
        console.log("Using fallback summary and title");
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
          title,
          language: finalLanguage,
          isRTL: isRTL,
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
    } catch (processingError) {
      console.error("Error in audio processing:", processingError);
      return new Response(
        JSON.stringify({ 
          error: `Error processing audio: ${processingError.message}`,
          errorDetails: {
            message: processingError.message,
            name: processingError.name
          }
        }),
        { 
          status: 422,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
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
