
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { generateSummary } from "./summaryService.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
    
    const { audioData, userContext, fileType = 'audio/mpeg', originalMimeType, estimatedSize } = body || {};
    
    if (!audioData) {
      console.error('No audio data provided in request');
      throw new Error('No audio data provided');
    }

    // Log user context for debugging but we won't use it for summarization
    console.log('User context received but not used for summary:', JSON.stringify(userContext, null, 2));
    console.log('Using system prompt from system_prompts table instead of user context');

    console.log('Processing audio transcription request:', {
      fileType: fileType || 'audio/mpeg',
      originalType: originalMimeType || 'unknown',
      userContextPresent: !!userContext,
      estimatedSize: estimatedSize || 'unknown',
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

    // Get transcription from Whisper
    console.log('Starting transcription with Whisper at', new Date().toISOString());
    const whisperResult = await transcribeWithWhisper(audioData, fileType);
    console.log('Whisper transcription completed at', new Date().toISOString());

    // Generate summary using OpenAI with system prompt (not user context)
    console.log('Starting summary generation at', new Date().toISOString());
    console.log('Using system prompt from system_prompts table for summary generation');
    const summary = await generateSummary(whisperResult.text);
    console.log('Summary generation completed at', new Date().toISOString());

    return new Response(
      JSON.stringify({
        success: true,
        transcription: whisperResult.text,
        summary: summary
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
