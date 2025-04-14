
/**
 * Handler for processing audio transcription requests
 */
import { splitBase64IntoChunks, processAllChunks } from "./chunkProcessor.ts";
import { transcribeWithWhisper } from "../whisperService.ts";
import { createSummaryWithTitle } from "../summaryService.ts";
import { extractRepresentativeSample } from "./sampleExtractor.ts";
import { detectRTLText, detectHebrewText } from "./languageDetector.ts";

// Maximum total payload size (100MB)
const MAX_TOTAL_SIZE = 100 * 1024 * 1024;

// Even smaller chunk size for better reliability (1MB instead of 1.5MB)
// Smaller chunks process more reliably with less memory usage
const CHUNK_SIZE = 1 * 1024 * 1024;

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
  try {
    const { audioData, fileType, originalMimeType, userContext } = requestData;
    
    if (!audioData) {
      throw new Error('Missing audio data');
    }

    // Check total audio data size
    const estimatedSizeMB = (audioData.length * 0.75 / (1024 * 1024)).toFixed(2);
    if (audioData.length * 0.75 > MAX_TOTAL_SIZE) {
      console.error(`Audio data too large: ${estimatedSizeMB}MB exceeds ${MAX_TOTAL_SIZE / (1024 * 1024)}MB limit`);
      throw new Error(`Audio data too large. Maximum size is ${MAX_TOTAL_SIZE / (1024 * 1024)}MB.`);
    }

    // Log file information
    console.log("Processing large audio file:", {
      fileType: fileType,
      originalType: originalMimeType,
      estimatedSizeMB: estimatedSizeMB,
      hasUserContext: !!userContext
    });

    // Split into smaller chunks for better reliability
    console.log(`Splitting audio data into chunks of ${CHUNK_SIZE / (1024 * 1024)}MB`);
    const chunks = splitBase64IntoChunks(audioData, CHUNK_SIZE);
    console.log(`Audio split into ${chunks.length} chunks`);
    
    // Track memory after splitting
    const memoryAfterSplit = Deno.memoryUsage();
    console.log(`Memory after splitting: RSS=${Math.round(memoryAfterSplit.rss/1024/1024)}MB, Heap=${Math.round(memoryAfterSplit.heapUsed/1024/1024)}/${Math.round(memoryAfterSplit.heapTotal/1024/1024)}MB`);
    
    // Release original audio data to free memory
    const chunksCount = chunks.length;
    let originalDataSize = audioData.length;
    
    // Clear the original data to free memory
    // @ts-ignore: Clearing for memory management
    requestData.audioData = null;
    
    try {
      // For very large files (over 30MB), just use the first chunk as a sample for the title
      const isLargeFile = parseFloat(estimatedSizeMB) > 30;
      
      // Process the first chunk to get a sample transcription
      console.log(`Processing sample chunk (${chunks[0].length} chars)`);
      const { text: sampleTranscription, language } = await transcribeWithWhisper(chunks[0], fileType);
      
      console.log("Sample transcription completed", { 
        sampleLength: sampleTranscription.length,
        detectedLanguage: language
      });
      
      // Generate a title based on this sample
      console.log("Generating title from sample");
      const { title } = await createSummaryWithTitle(sampleTranscription, language);
      console.log(`Title generated: "${title}"`);
      
      // For extremely large files, use limited chunk processing to avoid memory issues
      let fullTranscription, detectedLanguage;
      
      if (isLargeFile && chunks.length > 10) {
        console.log("File is very large, processing a representative sample of chunks");
        
        // For very large files, process only a sample of chunks (first, middle, and last sections)
        const sampleChunks = [
          chunks[0],
          chunks[Math.floor(chunks.length / 4)],
          chunks[Math.floor(chunks.length / 2)],
          chunks[Math.floor(3 * chunks.length / 4)],
          chunks[chunks.length - 1]
        ];
        
        // Process sample chunks
        const result = await processAllChunks(sampleChunks, fileType);
        fullTranscription = result.fullTranscription;
        detectedLanguage = result.language;
        
        console.log("Processed representative sample chunks", {
          transcriptionLength: fullTranscription.length
        });
      } else {
        // Now process all chunks and combine transcriptions
        console.log("Processing all audio chunks");
        const result = await processAllChunks(chunks, fileType);
        fullTranscription = result.fullTranscription;
        detectedLanguage = result.language;
      }
      
      // Track memory after processing all chunks
      const memoryAfterChunks = Deno.memoryUsage();
      console.log(`Memory after processing chunks: RSS=${Math.round(memoryAfterChunks.rss/1024/1024)}MB, Heap=${Math.round(memoryAfterChunks.heapUsed/1024/1024)}/${Math.round(memoryAfterChunks.heapTotal/1024/1024)}MB`);
      
      // Verify that we actually got a transcription
      if (!fullTranscription || fullTranscription.trim().length === 0) {
        throw new Error("Failed to generate a valid transcription from audio chunks");
      }
      
      console.log("All chunks processed, generating summary", {
        transcriptionLength: fullTranscription.length,
        language: detectedLanguage
      });
      
      // For very long transcriptions, send a representative sample to the summarization service
      // This helps reduce token usage while maintaining quality of the summary
      const transcriptionForSummary = fullTranscription.length > 12000 
        ? extractRepresentativeSample(fullTranscription)
        : fullTranscription;
      
      console.log(`Using ${transcriptionForSummary.length} chars for summary generation (${Math.round(transcriptionForSummary.length/fullTranscription.length*100)}% of full transcription)`);
      
      // Generate a summary on the processed transcription
      let summary;
      try {
        const result = await createSummaryWithTitle(transcriptionForSummary, language);
        summary = result.summary;
        console.log("Summary completed successfully", { 
          summaryLength: summary.length
        });
        
        // Track memory after summary
        const memoryAfterSummary = Deno.memoryUsage();
        console.log(`Memory after summary: RSS=${Math.round(memoryAfterSummary.rss/1024/1024)}MB, Heap=${Math.round(memoryAfterSummary.heapUsed/1024/1024)}/${Math.round(memoryAfterSummary.heapTotal/1024/1024)}MB`);
      } catch (summaryError) {
        console.error("Error in summary generation:", summaryError);
        summary = `[Summary could not be completed. Reason: ${summaryError.message}]

**Partial Transcription:**
${fullTranscription.substring(0, 500)}...`;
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
      
      console.log("Processing complete, returning results");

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
          chunksProcessed: chunksCount,
          originalDataSize: originalDataSize,
        }
      };
    } catch (processingError) {
      console.error("Error processing audio chunks:", processingError);
      throw new Error(`Failed to process audio chunks: ${processingError.message}`);
    }
  } catch (error) {
    console.error("Error in handleAudioProcessing:", error);
    // Re-throw with improved error message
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
