
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { transcribeWithWhisper } from "../transcribe-audio/whisperService.ts";
import { createSummary } from "../transcribe-audio/summaryService.ts";
import { detectRTLText, detectHebrewText } from "../transcribe-audio/services/languageDetector.ts";
import { base64ToUint8Array } from "../transcribe-audio/services/audioProcessor.ts";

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
    
    // We'll use a more robust approach for chunking the audio data
    // Instead of trying to directly split the base64 data (which breaks the audio format),
    // we'll decode the entire base64 string first, then split the binary data into chunks
    
    // Convert base64 to binary data
    console.log(`Decoding base64 data (${estimatedSizeMB}MB) to binary`);
    const binaryData = base64ToUint8Array(audioData);
    
    // Now we can safely chunk the binary data
    const chunkSize = Math.ceil(binaryData.length / numChunks);
    console.log(`Splitting binary data (${(binaryData.length / 1024 / 1024).toFixed(2)}MB) into ${numChunks} chunks of ~${(chunkSize / 1024 / 1024).toFixed(2)}MB each`);
    
    // Process each chunk
    let fullTranscription = '';
    let language = 'en'; // Default language
    
    for (let i = 0; i < numChunks; i++) {
      console.log(`Processing chunk ${i+1}/${numChunks}`);
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, binaryData.length);
      
      // Skip if we've reached the end of the data
      if (start >= binaryData.length) {
        console.log(`Skipping empty chunk ${i+1}`);
        continue;
      }
      
      // Extract this chunk's binary data
      const chunkBinary = binaryData.slice(start, end);
      
      // Convert back to base64 for processing
      const chunkBase64 = btoa(String.fromCharCode(...new Uint8Array(chunkBinary)));
      
      try {
        // Process this chunk
        console.log(`Transcribing chunk ${i+1} (${(chunkBinary.length / 1024 / 1024).toFixed(2)}MB)`);
        const chunkResult = await transcribeWithWhisper(chunkBase64, fileType);
        
        // Keep track of the language from the first chunk
        if (i === 0) {
          language = chunkResult.language;
        }
        
        // Append this chunk's transcription
        fullTranscription += (i > 0 ? ' ' : '') + chunkResult.text;
        console.log(`Chunk ${i+1} transcription complete: ${chunkResult.text.length} chars`);
      } catch (chunkError) {
        console.error(`Error processing chunk ${i+1}:`, chunkError);
        // Continue with other chunks even if one fails
        console.log("Continuing with partial transcription");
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
