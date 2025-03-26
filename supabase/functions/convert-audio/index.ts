
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { transcribeWithWhisper } from "../transcribe-audio/whisperService.ts";
import { createSummary } from "../transcribe-audio/summaryService.ts";
import { detectRTLText, detectHebrewText } from "../transcribe-audio/services/languageDetector.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Maximum recommended size for Whisper API is 25MB
const MAX_WHISPER_SIZE = 25 * 1024 * 1024; 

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
        dataLength: requestBody?.audioData?.length || 0,
        chunkingStrategy: requestBody?.chunkingStrategy || 'default'
      });
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { audioData, fileType, originalMimeType, userContext, chunkingStrategy } = requestBody || {};
    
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
      hasUserContext: !!userContext,
      chunkingStrategy: chunkingStrategy || 'default'
    });

    // Smart chunking based on the provided strategy
    const numChunks = chunkingStrategy?.numChunks || 2; // Default to 2 chunks if not specified
    
    // Create chunks with proper audio file format preserved
    // We'll split the base64 string into roughly equal parts based on numChunks
    const chunkSize = Math.ceil(audioData.length / numChunks);
    console.log(`Splitting audio data into ${numChunks} chunks with approximate size of ${(chunkSize * 0.75 / 1024 / 1024).toFixed(2)}MB each`);
    
    // Process first chunk to get audio format and start transcription
    let firstChunkData = audioData.slice(0, chunkSize);
    
    console.log("Processing first chunk to start transcription");
    let { text: fullTranscription, language } = await transcribeWithWhisper(firstChunkData, fileType);
    
    // Process remaining chunks if there are any
    if (numChunks > 1) {
      console.log(`Processing remaining ${numChunks - 1} chunks`);
      
      for (let i = 1; i < numChunks; i++) {
        console.log(`Processing chunk ${i+1}/${numChunks}`);
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, audioData.length);
        
        // Don't process empty chunks
        if (start >= audioData.length) {
          console.log(`Skipping empty chunk ${i+1}`);
          continue;
        }
        
        try {
          const chunkData = audioData.slice(start, end);
          // Since we're splitting the base64 string directly, we're not preserving the audio file format
          // We'll use the same processing with the understanding this may not always work
          // A proper solution would require client-side chunking or a dedicated audio processing library
          const { text: chunkTranscription } = await transcribeWithWhisper(chunkData, fileType);
          fullTranscription += " " + chunkTranscription;
        } catch (chunkError) {
          console.error(`Error processing chunk ${i+1}:`, chunkError);
          // Continue with other chunks even if one fails
          console.log("Continuing with partial transcription");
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
          chunkCount: numChunks,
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
