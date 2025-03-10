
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
    console.log('transcribe-audio function invoked');
    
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

    console.log('Processing audio transcription request:', {
      fileType: fileType || 'audio/mpeg',
      originalType: originalMimeType || 'unknown',
      userContextPresent: !!userContext,
      estimatedSize: estimatedSize || 'unknown'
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
    const whisperResult = await transcribeWithWhisper(audioData, fileType);

    // Generate summary using OpenAI without user context
    const summary = await generateSummary(whisperResult.text);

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
        error: error.message || 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
