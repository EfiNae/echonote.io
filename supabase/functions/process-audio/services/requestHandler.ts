
/**
 * Handler for processing audio transcription requests
 */
import { splitBase64IntoChunks, processAllChunks } from "./chunkProcessor.ts";
import { transcribeWithWhisper } from "../whisperService.ts";
import { createSummaryWithTitle } from "../summaryService.ts";
import { extractRepresentativeSample, validateChunkCoverage } from "./sampleExtractor.ts";
import { detectRTLText, detectHebrewText } from "./languageDetector.ts";
import { isValidBase64 } from "./audioProcessor.ts";

// Maximum total payload size (75MB)
const MAX_TOTAL_SIZE = 75 * 1024 * 1024; // Increased from 60MB to 75MB

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Handle the processing of an audio file for transcription and summarization
 * @param requestData The request data containing audio and context
 * @returns Object containing the transcription, summary, title and language information
 */
export async function handleAudioProcessing(requestData: any) {
  console.log("=== AUDIO PROCESSING STARTED ===");
  console.time("total_processing_time");
  
  const { audioData, fileType, originalMimeType, userContext } = requestData;
  
  if (!audioData) {
    console.error("Error: Missing audio data in request");
    throw new Error('Missing audio data');
  }

  // Validate that the audioData is actual base64 data
  if (!isValidBase64(audioData)) {
    console.error("Error: Invalid base64 data provided");
    throw new Error('Invalid base64 data format. The data appears to be corrupted or improperly encoded.');
  }

  // Check total audio data size
  const estimatedDataSize = audioData.length * 0.75;
  if (estimatedDataSize > MAX_TOTAL_SIZE) {
    console.error(`Audio data too large: ${(estimatedDataSize / (1024 * 1024)).toFixed(2)}MB exceeds ${MAX_TOTAL_SIZE / (1024 * 1024)}MB limit`);
    throw new Error(`Audio data too large. Maximum size is ${MAX_TOTAL_SIZE / (1024 * 1024)}MB.`);
  }

  // Log file information
  console.log("Processing audio file:", {
    fileType: fileType || "unknown",
    originalType: originalMimeType || "unknown",
    dataLength: audioData.length,
    estimatedSizeMB: (audioData.length * 0.75 / 1024 / 1024).toFixed(2),
    hasUserContext: !!userContext
  });

  try {
    console.time("chunk_splitting");
    // Split into manageable chunks
    const chunks = splitBase64IntoChunks(audioData);
    console.timeEnd("chunk_splitting");
    console.log(`Generated ${chunks.length} chunks for processing`);
    
    if (chunks.length === 0) {
      throw new Error("Failed to generate any audio chunks");
    }
    
    // Process the first chunk to get a sample transcription
    console.log(`Processing sample chunk (${chunks[0].length} chars)`);
    console.time("sample_transcription");
    const { text: sampleTranscription, language } = await transcribeWithWhisper(chunks[0], fileType);
    console.timeEnd("sample_transcription");
    
    console.log("Sample transcription completed", { 
      sampleLength: sampleTranscription.length,
      detectedLanguage: language,
      samplePreview: sampleTranscription.substring(0, 150) + "..."
    });
    
    // Generate a title based on this sample
    console.time("title_generation");
    const { title } = await createSummaryWithTitle(sampleTranscription, language);
    console.timeEnd("title_generation");
    console.log(`Generated title: "${title}"`);
    
    // Now process all chunks and combine transcriptions
    console.time("full_transcription");
    const { fullTranscription, language: detectedLanguage, chunkStats } = await processAllChunks(chunks, fileType);
    console.timeEnd("full_transcription");
    
    console.log("All chunks processed", {
      totalLength: fullTranscription.length,
      chunksProcessed: chunkStats.successful,
      chunksFailed: chunkStats.failed,
      coverage: `${((chunkStats.successful / chunkStats.total) * 100).toFixed(1)}%`
    });
    
    // For very long transcriptions, send a representative sample to the summarization service
    // This helps reduce token usage while maintaining quality of the summary
    console.time("sample_extraction");
    const transcriptionForSummary = fullTranscription.length > 15000 
      ? extractRepresentativeSample(fullTranscription)
      : fullTranscription;
    console.timeEnd("sample_extraction");
    
    console.log(`Using ${transcriptionForSummary.length} chars for summary generation (${Math.round(transcriptionForSummary.length/fullTranscription.length*100)}% of full transcription)`);
    
    // Generate a summary on the processed transcription
    let summary;
    try {
      console.time("summary_generation");
      const result = await createSummaryWithTitle(transcriptionForSummary, language);
      summary = result.summary;
      console.timeEnd("summary_generation");
      
      console.log("Summary completed successfully", { 
        summaryLength: summary.length,
        summaryPreview: summary.substring(0, 150) + "..."
      });
    } catch (summaryError) {
      console.error("Error in summary generation:", summaryError);
      summary = `[Summary could not be completed. Reason: ${summaryError.message}]

**Partial Transcription:**
${fullTranscription.substring(0, 800)}...`;
      console.log("Using fallback summary");
    }

    // Check for Hebrew/RTL content
    const transcriptionHasHebrew = detectHebrewText(fullTranscription);
    const summaryHasHebrew = detectHebrewText(summary);
    const transcriptionHasRTL = detectRTLText(fullTranscription);
    const summaryHasRTL = detectRTLText(summary);
    
    // Determine language and RTL status
    let finalLanguage = detectedLanguage;
    let isRTL = false;
    
    if (transcriptionHasHebrew || summaryHasHebrew) {
      finalLanguage = 'he';
      isRTL = true;
    } else if (transcriptionHasRTL || summaryHasRTL) {
      finalLanguage = detectedLanguage === 'ar' ? 'ar' : 'ar';
      isRTL = true;
    } else {
      const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
      isRTL = rtlLanguages.includes(detectedLanguage);
    }
    
    console.log("Language detection complete", {
      originalLanguage: language,
      finalLanguage,
      isRTL,
      hebrewDetected: transcriptionHasHebrew || summaryHasHebrew,
      rtlDetected: transcriptionHasRTL || summaryHasRTL
    });
    
    console.timeEnd("total_processing_time");
    console.log("=== AUDIO PROCESSING COMPLETED ===");

    return {
      transcription: fullTranscription,
      summary,
      title,
      language: finalLanguage,
      isRTL,
      processingDetails: {
        transcriptionLength: fullTranscription.length,
        summaryLength: summary.length,
        model: "gpt-4o-mini",
        chunksProcessed: chunkStats.successful,
        chunksFailed: chunkStats.failed,
        chunksTotal: chunkStats.total,
        processingTime: {
          unit: "ms",
          description: "Processing time in milliseconds (from performance.now())"
        }
      }
    };
  } catch (error) {
    console.error("Unhandled error in audio processing:", error);
    console.timeEnd("total_processing_time");
    console.log("=== AUDIO PROCESSING FAILED ===");
    throw error;
  }
}

/**
 * Validate request size against limits
 * @param contentLength Content length header value
 * @returns Error response if too large, or null if valid
 */
export function validateRequestSize(contentLength: string | null) {
  if (contentLength && parseInt(contentLength) > MAX_TOTAL_SIZE) {
    console.error(`Payload too large: ${(parseInt(contentLength) / (1024 * 1024)).toFixed(2)}MB exceeds ${MAX_TOTAL_SIZE / (1024 * 1024)}MB limit`);
    return new Response(
      JSON.stringify({ 
        error: `Payload too large. Maximum size is ${MAX_TOTAL_SIZE / (1024 * 1024)}MB.`,
        code: 'payload_too_large'
      }),
      { 
        status: 413, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
  return null;
}

/**
 * Get CORS headers for response objects
 * @returns Object containing CORS headers
 */
export function getCorsHeaders() {
  return corsHeaders;
}
