
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { transcribeWithWhisper } from "./whisperService.ts";
import { createSummaryWithTitle } from "./summaryService.ts";
import { detectRTLText, detectHebrewText } from "./services/languageDetector.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Max chunk size for processing (in bytes)
const MAX_CHUNK_SIZE = 5 * 1024 * 1024; // 5MB

// Maximum total payload size (60MB)
const MAX_TOTAL_SIZE = 60 * 1024 * 1024; // CHANGE: Increased from 40MB to 60MB

// Function to split base64 into chunks
function splitBase64IntoChunks(base64Data: string, maxChunkSize = MAX_CHUNK_SIZE) {
  // Base64 uses about 4 characters to represent 3 bytes
  // So we need to adjust the chunk size accordingly
  const charactersPerChunk = Math.floor(maxChunkSize * 4 / 3);
  
  const chunks = [];
  for (let i = 0; i < base64Data.length; i += charactersPerChunk) {
    chunks.push(base64Data.slice(i, i + charactersPerChunk));
  }
  
  console.log(`Split base64 data (${base64Data.length} chars) into ${chunks.length} chunks`);
  return chunks;
}

// Function to extract a representative sample from a long transcription
// UPDATED: Increased sample size from 1500 to 5000 characters and improved sampling
function extractRepresentativeSample(transcription: string, maxLength = 5000): string {
  if (transcription.length <= maxLength) {
    return transcription;
  }
  
  // For very long transcriptions, take more strategic samples
  // to better represent the full content
  const numSections = 5; // Get 5 sections from throughout the recording
  const sectionLength = Math.floor(maxLength / numSections);
  
  let sample = '';
  
  // Calculate positions for our samples 
  // (beginning, 25%, 50%, 75%, and end of the transcript)
  for (let i = 0; i < numSections; i++) {
    const position = Math.floor((transcription.length - sectionLength) * (i / (numSections - 1)));
    
    // Extract this section
    const section = transcription.substring(position, position + sectionLength);
    
    // Find a good starting point (beginning of a sentence when possible)
    let startPos = 0;
    if (i > 0) {
      const firstPeriod = section.indexOf('. ');
      if (firstPeriod !== -1 && firstPeriod < 100) {
        startPos = firstPeriod + 2;
      }
    }
    
    // Add a section marker and the extract
    sample += `\n\n[SECTION ${i+1}]\n${section.substring(startPos)}`;
  }
  
  return sample;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("Process audio function called");
    
    // Check content length early if available
    const contentLength = req.headers.get('content-length');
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
    
    const requestBody = await req.json();
    const { audioData, fileType, originalMimeType, userContext } = requestBody;
    
    if (!audioData) {
      throw new Error('Missing audio data');
    }

    // Check total audio data size
    if (audioData.length * 0.75 > MAX_TOTAL_SIZE) {
      console.error(`Audio data too large: ${(audioData.length * 0.75 / (1024 * 1024)).toFixed(2)}MB exceeds ${MAX_TOTAL_SIZE / (1024 * 1024)}MB limit`);
      return new Response(
        JSON.stringify({ 
          error: `Audio data too large. Maximum size is ${MAX_TOTAL_SIZE / (1024 * 1024)}MB.`,
          code: 'payload_too_large' 
        }),
        { 
          status: 413, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Log file information
    console.log("Processing large audio file:", {
      fileType: fileType,
      originalType: originalMimeType,
      dataLength: audioData.length,
      estimatedSizeMB: (audioData.length * 0.75 / 1024 / 1024).toFixed(2),
      hasUserContext: !!userContext
    });

    // Split into manageable chunks
    const chunks = splitBase64IntoChunks(audioData);
    console.log(`Processing ${chunks.length} chunks`);
    
    // For very large files, we could process multiple chunks in parallel
    // But for now, let's process just one chunk as a test
    const sampleChunk = chunks[0];
    
    // Process the first chunk to get a sample transcription
    console.log(`Processing sample chunk (${sampleChunk.length} chars)`);
    const { text: sampleTranscription, language } = await transcribeWithWhisper(sampleChunk, fileType);
    
    console.log("Sample transcription completed", { 
      sampleLength: sampleTranscription.length,
      detectedLanguage: language
    });
    
    // Generate a title based on this sample
    const { title } = await createSummaryWithTitle(sampleTranscription, language);
    
    // Now process all chunks and combine transcriptions
    let fullTranscription = '';
    
    for (let i = 0; i < chunks.length; i++) {
      console.log(`Processing chunk ${i+1}/${chunks.length}`);
      try {
        const { text: chunkTranscription } = await transcribeWithWhisper(chunks[i], fileType);
        fullTranscription += chunkTranscription + ' ';
        console.log(`Chunk ${i+1} transcription added (${chunkTranscription.length} chars)`);
      } catch (error) {
        console.error(`Error processing chunk ${i+1}:`, error);
        // Continue with other chunks even if one fails
      }
    }
    
    console.log("All chunks processed, generating summary");
    
    // For very long transcriptions, send a representative sample to the summarization service
    // This helps reduce token usage while maintaining quality of the summary
    const transcriptionForSummary = fullTranscription.length > 15000 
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
        title,
        language: finalLanguage,
        isRTL,
        processingDetails: {
          transcriptionLength: fullTranscription.length,
          summaryLength: summary.length,
          model: "gpt-4o-mini",
          chunksProcessed: chunks.length,
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error("Error in process-audio function:", error);
    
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
});
