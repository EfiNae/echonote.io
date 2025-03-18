
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { generateSummary } from "./summaryService.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/**
 * Validates if a string is properly base64 encoded by checking a sample
 */
function isValidBase64(str: string): boolean {
  if (!str || typeof str !== 'string') return false;
  
  try {
    // Try to decode a small sample first
    const testSample = str.substring(0, 100);
    atob(testSample);
    return true;
  } catch (e) {
    return false;
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('transcribe-audio function invoked at', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed');
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    // Handle summary-only requests (for chunked processing)
    if (body.generateSummaryOnly && body.transcriptionOnly) {
      console.log('Processing summary-only request for chunked transcription');
      
      const summary = await generateSummary(
        body.transcriptionOnly,
        undefined,
        body.detectedLanguage
      );
      
      return new Response(
        JSON.stringify({
          success: true,
          summary: summary,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const { audioData, fileType = 'audio/mpeg', originalMimeType, estimatedSize, isChunked, chunkInfo } = body || {};
    
    if (!audioData) {
      console.error('No audio data provided in request');
      throw new Error('No audio data provided');
    }

    // Validate base64 data
    if (!isValidBase64(audioData.replace(/^data:.*?;base64,/, ''))) {
      console.error('Invalid base64 data provided');
      throw new Error('Invalid base64 encoding in audio data. Please check the format of the uploaded file.');
    }

    console.log('Processing audio transcription request:', {
      fileType: fileType || 'audio/mpeg',
      originalType: originalMimeType || 'unknown',
      estimatedSize: estimatedSize || 'unknown',
      isChunked: isChunked || false,
      chunkInfo: chunkInfo ? `${chunkInfo.index + 1}/${chunkInfo.total}` : 'N/A',
      timestamp: new Date().toISOString()
    });

    // Calculate base64 size
    const base64Size = audioData.length * 0.75; // Approximate actual size in bytes
    const MAX_SIZE = 25 * 1024 * 1024; // 25MB limit (OpenAI's Whisper API has a 25MB limit)
    
    if (base64Size > MAX_SIZE) {
      console.error(`File too large for OpenAI API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit`);
      throw new Error(`Audio file too large for OpenAI's Whisper API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit. The file was compressed but is still too large.`);
    }

    // Log compression results
    console.log(`Audio file size after compression: ${Math.round(base64Size / 1024 / 1024)}MB`);

    // Step 1: Get transcription from Whisper with auto-language detection
    console.log('Starting transcription with Whisper at', new Date().toISOString());
    const whisperResult = await transcribeWithWhisper(audioData, fileType);
    console.log('Whisper transcription completed at', new Date().toISOString());
    console.log(`Detected language: ${whisperResult.language || 'unknown'}`);
    
    // Detect if the transcription is in Hebrew or another RTL language
    const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
    const isRTL = rtlRegex.test(whisperResult.text);
    console.log(`Detected ${isRTL ? 'RTL' : 'LTR'} language in transcription`);

    // For chunked processing, we skip the summary generation and return just the transcription
    if (isChunked) {
      console.log(`Returning transcription only for chunk ${chunkInfo?.index + 1}/${chunkInfo?.total}`);
      return new Response(
        JSON.stringify({
          success: true,
          transcription: whisperResult.text,
          language: whisperResult.language,
          isRTL: isRTL
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 2: Generate summary using OpenAI with system prompt and language info
    console.log('Starting summary generation with system prompt at', new Date().toISOString());
    const summary = await generateSummary(
      whisperResult.text, 
      undefined, 
      whisperResult.language
    );
    console.log('Summary generation completed at', new Date().toISOString());

    return new Response(
      JSON.stringify({
        success: true,
        transcription: whisperResult.text,
        summary: summary,
        language: whisperResult.language,
        isRTL: isRTL
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in transcribe-audio function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
