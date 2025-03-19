
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { generateSummary } from "./summaryService.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MAX_AUDIO_DURATION_SECONDS = 14400; // 4 hours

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
    
    const { audioData, fileType = 'audio/mpeg', originalMimeType, estimatedSize } = body || {};
    
    if (!audioData) {
      console.error('No audio data provided in request');
      throw new Error('No audio data provided');
    }

    console.log('Processing audio transcription request:', {
      fileType: fileType || 'audio/mpeg',
      originalType: originalMimeType || 'unknown',
      estimatedSize: estimatedSize || 'unknown',
      timestamp: new Date().toISOString()
    });

    // Calculate base64 size
    const base64Size = audioData.length * 0.75; // Approximate actual size in bytes
    const MAX_SIZE = 25 * 1024 * 1024; // 25MB limit (OpenAI's Whisper API has a 25MB limit)
    
    if (base64Size > MAX_SIZE) {
      console.error(`File too large for OpenAI API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit`);
      throw new Error(`Audio file too large for OpenAI's Whisper API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit. Please upload a smaller file or record a shorter audio clip.`);
    }

    // Log compression results
    console.log(`Audio file size after compression: ${Math.round(base64Size / 1024 / 1024)}MB, starting transcription at ${new Date().toISOString()}`);

    // Step 1: Get transcription from Whisper with auto-language detection
    console.log('Starting transcription with Whisper at', new Date().toISOString());
    console.log('This may take several minutes for longer audio files...');
    
    let whisperResult;
    try {
      whisperResult = await transcribeWithWhisper(audioData, fileType);
      console.log('Whisper transcription completed at', new Date().toISOString());
      console.log(`Detected language: ${whisperResult.language || 'unknown'}`);
    } catch (error: any) {
      console.error('Whisper API error:', error);
      
      // Check if the error might be related to audio duration
      const errorMsg = error.message || '';
      if (errorMsg.includes('duration') || errorMsg.includes('too long') || 
          errorMsg.includes('Request timed out') || errorMsg.includes('timed out') ||
          errorMsg.includes('timeout')) {
        throw new Error(`The audio file processing timed out. For files longer than 60 minutes, processing may take several minutes. Try again with a shorter recording or wait longer for processing to complete. Maximum duration is ${MAX_AUDIO_DURATION_SECONDS/60} minutes.`);
      }
      
      // Re-throw the original error if it's not a duration issue
      throw error;
    }
    
    // Detect if the transcription is in Hebrew or another RTL language
    const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
    const isRTL = rtlRegex.test(whisperResult.text);
    console.log(`Detected ${isRTL ? 'RTL' : 'LTR'} language in transcription`);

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
