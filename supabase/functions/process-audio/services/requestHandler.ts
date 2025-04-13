
/**
 * Handler for processing audio transcription requests
 */
import { splitBase64IntoChunks, processAllChunks } from "./chunkProcessor.ts";
import { transcribeWithWhisper } from "../whisperService.ts";
import { createSummaryWithTitle } from "../summaryService.ts";
import { extractRepresentativeSample, validateChunkCoverage, createChunkDiagnostics } from "./sampleExtractor.ts";
import { detectRTLText, detectHebrewText } from "./languageDetector.ts";
import { isValidBase64, sanitizeBase64 } from "./audioProcessor.ts";

// Maximum total payload size (80MB)
const MAX_TOTAL_SIZE = 80 * 1024 * 1024;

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
  const processingStart = performance.now();
  
  try {
    // Extract the data from the request
    const { audioData, fileType, originalMimeType, userContext, clientTimestamp } = requestData;
    
    if (clientTimestamp) {
      console.log(`Processing request from client timestamp: ${clientTimestamp}`);
    }
    
    if (!audioData) {
      console.error("Error: Missing audio data in request");
      throw new Error('Missing audio data');
    }

    // Try to sanitize the base64 data first
    let processedAudioData = audioData;
    
    try {
      processedAudioData = sanitizeBase64(audioData);
      console.log("Sanitized base64 data");
    } catch (sanitizeError) {
      console.warn("Warning: Failed to sanitize base64 data, using original:", sanitizeError);
    }

    // Validate that the audioData is actual base64 data
    if (!isValidBase64(processedAudioData)) {
      console.error("Error: Invalid base64 data provided");
      throw new Error('Invalid base64 data format. The data appears to be corrupted or improperly encoded.');
    }

    // Check total audio data size
    const estimatedDataSize = processedAudioData.length * 0.75;
    if (estimatedDataSize > MAX_TOTAL_SIZE) {
      console.error(`Audio data too large: ${(estimatedDataSize / (1024 * 1024)).toFixed(2)}MB exceeds ${MAX_TOTAL_SIZE / (1024 * 1024)}MB limit`);
      throw new Error(`Audio data too large. Maximum size is ${MAX_TOTAL_SIZE / (1024 * 1024)}MB.`);
    }

    // Log file information
    console.log("Processing audio file:", {
      fileType: fileType || "unknown",
      originalType: originalMimeType || "unknown",
      dataLength: processedAudioData.length,
      estimatedSizeMB: (processedAudioData.length * 0.75 / 1024 / 1024).toFixed(2),
      hasUserContext: !!userContext,
      processingStartTime: new Date().toISOString()
    });

    const processingMetrics = {
      timings: {} as Record<string, number>,
      chunkStats: {
        total: 0,
        successful: 0,
        failed: 0,
        failedIndexes: [] as number[]
      },
      errors: [] as string[],
      memoryUsage: [] as Array<{stage: string, value: number}> // Track memory usage
    };
    
    // Record memory usage at start
    processingMetrics.memoryUsage.push({
      stage: 'start',
      value: Deno.memoryUsage().heapUsed / (1024 * 1024) // MB
    });

    try {
      console.time("chunk_splitting");
      // Split into manageable chunks with smaller chunk size
      const chunks = splitBase64IntoChunks(processedAudioData);
      console.timeEnd("chunk_splitting");
      
      // Record memory usage after chunk splitting
      processingMetrics.memoryUsage.push({
        stage: 'after_chunk_splitting',
        value: Deno.memoryUsage().heapUsed / (1024 * 1024) // MB
      });
      
      processingMetrics.timings.chunkSplitting = performance.now() - processingStart;
      
      console.log(`Generated ${chunks.length} chunks for processing`);
      processingMetrics.chunkStats.total = chunks.length;
      
      if (chunks.length === 0) {
        throw new Error("Failed to generate any audio chunks");
      }
      
      // Process the first chunk to get a sample transcription
      console.log(`Processing sample chunk (${chunks[0].length} chars)`);
      console.time("sample_transcription");
      
      // Add retries for the sample chunk processing
      let sampleTranscription, language;
      let sampleAttempts = 0;
      const maxSampleAttempts = 3;
      let sampleError;
      
      while (sampleAttempts < maxSampleAttempts) {
        try {
          const result = await transcribeWithWhisper(chunks[0], fileType);
          sampleTranscription = result.text;
          language = result.language;
          break;
        } catch (error) {
          sampleError = error;
          console.error(`Sample transcription attempt ${sampleAttempts + 1} failed:`, error);
          sampleAttempts++;
          
          if (sampleAttempts < maxSampleAttempts) {
            const backoffMs = Math.pow(2, sampleAttempts) * 1000;
            console.log(`Retrying sample in ${backoffMs}ms...`);
            await new Promise(resolve => setTimeout(resolve, backoffMs));
          }
        }
      }
      
      if (!sampleTranscription) {
        throw sampleError || new Error("Failed to transcribe sample chunk after multiple attempts");
      }
      
      console.timeEnd("sample_transcription");
      processingMetrics.timings.sampleTranscription = performance.now() - processingStart;
      
      // Record memory usage after sample transcription
      processingMetrics.memoryUsage.push({
        stage: 'after_sample_transcription',
        value: Deno.memoryUsage().heapUsed / (1024 * 1024) // MB
      });
      
      console.log("Sample transcription completed", { 
        sampleLength: sampleTranscription.length,
        detectedLanguage: language,
        samplePreview: sampleTranscription.substring(0, 150) + "..."
      });
      
      // Generate a title based on this sample
      console.time("title_generation");
      const { title } = await createSummaryWithTitle(sampleTranscription, language);
      console.timeEnd("title_generation");
      processingMetrics.timings.titleGeneration = performance.now() - processingStart;
      console.log(`Generated title: "${title}"`);
      
      // Now process all chunks and combine transcriptions
      console.time("full_transcription");
      const { fullTranscription, language: detectedLanguage, chunkStats, failedChunks } = await processAllChunks(chunks, fileType);
      console.timeEnd("full_transcription");
      processingMetrics.timings.fullTranscription = performance.now() - processingStart;
      
      // Record memory usage after full transcription
      processingMetrics.memoryUsage.push({
        stage: 'after_full_transcription',
        value: Deno.memoryUsage().heapUsed / (1024 * 1024) // MB
      });
      
      // Update metrics with chunk processing stats
      processingMetrics.chunkStats.successful = chunkStats.successful;
      processingMetrics.chunkStats.failed = chunkStats.failed;
      if (failedChunks && failedChunks.length > 0) {
        processingMetrics.chunkStats.failedIndexes = failedChunks.map(f => f.index);
        processingMetrics.errors = failedChunks.map(f => `Chunk ${f.index}: ${f.error}`);
      }
      
      // Generate chunk diagnostics
      const chunkDiagnostics = createChunkDiagnostics(
        fullTranscription.split('\n\n[CHUNK'),
        failedChunks
      );
      
      console.log("All chunks processed", {
        totalLength: fullTranscription.length,
        chunksProcessed: chunkStats.successful,
        chunksFailed: chunkStats.failed,
        coverage: `${((chunkStats.successful / chunkStats.total) * 100).toFixed(1)}%`
      });
      
      // For very long transcriptions, send a smaller representative sample to the summarization service
      // This helps reduce token usage while maintaining quality of the summary
      console.time("sample_extraction");
      const transcriptionForSummary = fullTranscription.length > 15000 
        ? extractRepresentativeSample(fullTranscription, 10000) // Reduce sample size to 10K chars
        : fullTranscription;
      console.timeEnd("sample_extraction");
      processingMetrics.timings.sampleExtraction = performance.now() - processingStart;
      
      console.log(`Using ${transcriptionForSummary.length} chars for summary generation (${Math.round(transcriptionForSummary.length/fullTranscription.length*100)}% of full transcription)`);
      
      // Generate a summary on the processed transcription
      let summary;
      try {
        console.time("summary_generation");
        const result = await createSummaryWithTitle(transcriptionForSummary, language);
        summary = result.summary;
        console.timeEnd("summary_generation");
        processingMetrics.timings.summaryGeneration = performance.now() - processingStart;
        
        // Record memory usage after summary generation
        processingMetrics.memoryUsage.push({
          stage: 'after_summary_generation',
          value: Deno.memoryUsage().heapUsed / (1024 * 1024) // MB
        });
        
        console.log("Summary completed successfully", { 
          summaryLength: summary.length,
          summaryPreview: summary.substring(0, 150) + "..."
        });
      } catch (summaryError) {
        console.error("Error in summary generation:", summaryError);
        processingMetrics.errors.push(`Summary generation: ${summaryError.message}`);
        
        // Try with a smaller sample if the full summary generation failed
        if (transcriptionForSummary.length > 8000) {
          try {
            console.log("Retrying summary with a smaller sample");
            const smallerSample = transcriptionForSummary.substring(0, 8000) + 
              "\n\n[...]\n\n" + 
              transcriptionForSummary.substring(transcriptionForSummary.length - 4000);
            
            const result = await createSummaryWithTitle(smallerSample, language);
            summary = result.summary + "\n\n[Note: This summary is based on a partial transcription due to processing limitations.]";
          } catch (retryError) {
            console.error("Error in retry summary generation:", retryError);
            summary = `[Summary could not be completed. Reason: ${summaryError.message}]

**Partial Transcription:**
${fullTranscription.substring(0, 800)}...`;
          }
        } else {
          summary = `[Summary could not be completed. Reason: ${summaryError.message}]

**Partial Transcription:**
${fullTranscription.substring(0, 800)}...`;
        }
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
      
      // Final memory usage
      processingMetrics.memoryUsage.push({
        stage: 'end',
        value: Deno.memoryUsage().heapUsed / (1024 * 1024) // MB
      });
      
      console.timeEnd("total_processing_time");
      processingMetrics.timings.total = performance.now() - processingStart;
      console.log("=== AUDIO PROCESSING COMPLETED ===");

      // Check for incomplete transcription and add a note if needed
      let transcriptionNote = "";
      if (chunkStats.failed > 0 || chunkStats.successful < chunkStats.total) {
        const coveragePercent = ((chunkStats.successful / chunkStats.total) * 100).toFixed(1);
        transcriptionNote = `[Note: This transcription may be incomplete. Approximately ${coveragePercent}% of the audio was successfully processed.]`;
        
        if (transcriptionNote && !summary.includes("[Note: This")) {
          summary = summary + "\n\n" + transcriptionNote;
        }
      }

      return {
        transcription: transcriptionNote ? transcriptionNote + "\n\n" + fullTranscription : fullTranscription,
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
          processingMetrics,
          chunkDiagnostics,
          memoryUsage: processingMetrics.memoryUsage,
          processingTimeMs: performance.now() - processingStart
        }
      };
    } catch (error) {
      // Try to free up memory
      processedAudioData = "";
      
      console.error("Unhandled error in audio processing:", error);
      console.timeEnd("total_processing_time");
      console.log("=== AUDIO PROCESSING FAILED ===");
      
      // Enhanced error response with diagnostics
      const errorDetails = {
        message: error.message,
        stack: error.stack,
        metrics: processingMetrics,
        time: new Date().toISOString(),
        memoryUsage: Deno.memoryUsage().heapUsed / (1024 * 1024) // MB
      };
      
      console.error("Extended error diagnostics:", JSON.stringify(errorDetails, null, 2));
      throw error;
    }
  } catch (outerError) {
    console.error("Fatal error in handleAudioProcessing:", outerError);
    
    // Provide a more detailed error with a user-friendly message
    const errorMessage = outerError.message || "Unknown error";
    const userFriendlyMessage = errorMessage.includes("too large") 
      ? "File is too large for processing. Please use a smaller file or lower quality audio."
      : errorMessage.includes("memory") || errorMessage.includes("heap")
      ? "Server ran out of memory while processing this file. Please use a smaller file or try again later."
      : errorMessage.includes("timeout") || errorMessage.includes("deadline")
      ? "Processing took too long and timed out. Please use a smaller file or try again later."
      : "Error processing audio. Please try again with a smaller file.";
    
    throw new Error(userFriendlyMessage);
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
        code: 'payload_too_large',
        timestamp: new Date().toISOString()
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
