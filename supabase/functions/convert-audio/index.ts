
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { transcribeWithWhisper } from "../transcribe-audio/whisperService.ts";
import { createSummary } from "../transcribe-audio/summaryService.ts";
import { detectRTLText, detectHebrewText } from "../transcribe-audio/services/languageDetector.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Chunk size in characters (approximately 6MB of base64 data)
const CHUNK_SIZE = 6 * 1024 * 1024; 

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log("Convert audio function called");
    
    // Parse the request body
    let requestBody;
    try {
      requestBody = await req.json();
      console.log("Request body parsed successfully", {
        hasAudioData: !!requestBody?.audioData,
        fileType: requestBody?.fileType,
        dataLength: requestBody?.audioData?.length || 0
      });
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { audioData, fileType, originalMimeType, userContext } = requestBody || {};
    
    if (!audioData) {
      throw new Error('Missing audio data');
    }

    // Log file information
    const estimatedSizeMB = (audioData.length * 0.75 / 1024 / 1024).toFixed(2);
    console.log("Processing large audio file:", {
      fileType: fileType,
      originalType: originalMimeType,
      dataLength: audioData.length,
      estimatedSizeMB: estimatedSizeMB,
      hasUserContext: !!userContext
    });

    // Split audio data into chunks to handle large files
    const chunks = [];
    for (let i = 0; i < audioData.length; i += CHUNK_SIZE) {
      chunks.push(audioData.slice(i, i + CHUNK_SIZE));
    }
    
    console.log(`Split audio data into ${chunks.length} chunks for processing`);
    
    // Process first chunk to get audio format and start transcription
    console.log("Processing first chunk to start transcription");
    const { text: initialTranscription, language } = await transcribeWithWhisper(chunks[0], fileType);
    
    let fullTranscription = initialTranscription;
    
    // Process remaining chunks if there are any
    if (chunks.length > 1) {
      console.log(`Processing remaining ${chunks.length - 1} chunks`);
      
      for (let i = 1; i < chunks.length; i++) {
        console.log(`Processing chunk ${i+1}/${chunks.length}`);
        try {
          const { text: chunkTranscription } = await transcribeWithWhisper(chunks[i], fileType);
          fullTranscription += " " + chunkTranscription;
        } catch (chunkError) {
          console.error(`Error processing chunk ${i+1}:`, chunkError);
          // Continue with other chunks even if one fails
        }
      }
    }
    
    console.log("All chunks processed. Total transcription length:", fullTranscription.length);
    
    // Generate summary
    console.log("Starting summary generation");
    let summary;
    try {
      summary = await createSummary(fullTranscription, language);
      console.log("Summary completed successfully", { summaryLength: summary.length });
    } catch (summaryError) {
      console.error("Error in summary generation:", summaryError);
      summary = `Summary generation failed for large file. Reason: ${summaryError.message}

Partial transcription:
${fullTranscription.substring(0, 1000)}...`;
    }
    
    // Handle RTL/language detection
    const transcriptionHasHebrew = detectHebrewText(fullTranscription);
    const summaryHasHebrew = detectHebrewText(summary);
    const transcriptionHasRTL = detectRTLText(fullTranscription);
    const summaryHasRTL = detectRTLText(summary);
    
    let finalLanguage = language;
    let isRTL = false;
    
    if (transcriptionHasHebrew || summaryHasHebrew) {
      finalLanguage = 'he';
      isRTL = true;
    } else if (transcriptionHasRTL || summaryHasRTL) {
      finalLanguage = language === 'ar' ? 'ar' : 'ar';
      isRTL = true;
    } else {
      const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
      isRTL = rtlLanguages.includes(language);
    }
    
    return new Response(
      JSON.stringify({
        transcription: fullTranscription,
        summary,
        language: finalLanguage,
        isRTL: isRTL,
        processingDetails: {
          chunkCount: chunks.length,
          transcriptionLength: fullTranscription.length,
          summaryLength: summary.length,
          model: "gpt-4o-mini"
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error in convert-audio function:", error.message);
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
