
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { transcribeWithWhisper } from "./whisperService.ts";
import { generateSummary } from "./summaryService.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/**
 * More thorough base64 validation that checks string format, length and sample decoding
 */
function isValidBase64(str: string): boolean {
  if (!str || typeof str !== 'string') return false;
  
  // Remove any data URL prefix
  const cleanStr = str.replace(/^data:.*?;base64,/, '').trim();
  
  // Check if string length is a multiple of 4 (required for valid base64)
  if (cleanStr.length % 4 !== 0) {
    console.error('Base64 length is not a multiple of 4');
    return false;
  }
  
  // Check if string contains only valid base64 characters
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleanStr)) {
    console.error('Base64 contains invalid characters');
    return false;
  }
  
  try {
    // Try to decode samples from different parts of the string
    // Start, middle and end
    const startSample = cleanStr.substring(0, Math.min(100, cleanStr.length));
    atob(startSample);
    
    if (cleanStr.length > 10000) {
      const middleSample = cleanStr.substring(Math.floor(cleanStr.length / 2), 
                                           Math.min(Math.floor(cleanStr.length / 2) + 100, cleanStr.length));
      atob(middleSample);
    }
    
    if (cleanStr.length > 200) {
      const endSample = cleanStr.substring(Math.max(0, cleanStr.length - 100));
      atob(endSample);
    }
    
    return true;
  } catch (e) {
    console.error('Base64 decoding test failed:', e);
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
    
    // Start tracking execution time
    const startTime = Date.now();
    
    // Get content-length from headers
    const contentLength = req.headers.get('content-length');
    console.log('Request content length:', contentLength);
    
    // Parse request body with better error handling
    let body;
    let rawText = '';
    
    try {
      // First check if we can read the request body
      try {
        // Try to read the request body as a stream first
        const reader = req.body?.getReader();
        if (!reader) {
          throw new Error('Request body is empty or not readable');
        }
        
        const chunks: Uint8Array[] = [];
        let totalSize = 0;
        
        // Read the stream in chunks
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          chunks.push(value);
          totalSize += value.length;
          
          // Safety check - don't read more than 50MB to prevent memory issues
          if (totalSize > 50 * 1024 * 1024) {
            console.error('Request body too large, stopping read at 50MB');
            break;
          }
        }
        
        // Combine chunks
        const entireBody = new Uint8Array(totalSize);
        let position = 0;
        for (const chunk of chunks) {
          entireBody.set(chunk, position);
          position += chunk.length;
        }
        
        // Convert to text
        rawText = new TextDecoder().decode(entireBody);
        console.log(`Successfully read request body, length: ${rawText.length}`);
      } catch (streamError) {
        console.error('Error reading request body stream:', streamError);
        throw new Error(`Failed to read request body: ${streamError.message}`);
      }
      
      // Check if the request body is empty
      if (!rawText || rawText.trim() === '') {
        console.error('Request body is empty');
        throw new Error('Empty request body');
      }
      
      console.log(`Request body length: ${rawText.length} characters`);
      
      // Test if the raw text is valid JSON
      try {
        body = JSON.parse(rawText);
        console.log('Request body successfully parsed as JSON');
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        
        // If the parse error is due to the large size, log that specifically
        if (rawText.length > 6 * 1024 * 1024) { // > 6MB
          console.error('Request body is too large, likely exceeding payload limits');
          throw new Error('Request body exceeds size limits. Please use chunked processing.');
        }
        
        // Log a sample of the body text to diagnose the issue
        console.error('Body text sample (first 100 chars):', rawText.substring(0, 100));
        throw new Error(`Failed to parse JSON: ${parseError.message}`);
      }
    } catch (err) {
      console.error('Error reading or parsing request body:', err);
      throw new Error(`Invalid request body format: ${err.message}`);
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

    // Get cleaned version of the base64 data for validation
    const cleanedBase64 = audioData.replace(/^data:.*?;base64,/, '').trim();
    
    // Log some diagnostic info about the audio data
    console.log('Audio data diagnostics:', {
      length: cleanedBase64.length,
      startsWithData: audioData.startsWith('data:'),
      firstFewChars: cleanedBase64.substring(0, 10) + '...',
      lastFewChars: '...' + cleanedBase64.substring(cleanedBase64.length - 10)
    });
    
    // Validate base64 data more thoroughly
    if (!isValidBase64(cleanedBase64)) {
      console.error('Invalid base64 data provided - validation failed');
      throw new Error('Invalid base64 encoding in audio data. Please check the format of the uploaded file.');
    }

    console.log('Processing audio transcription request:', {
      fileType: fileType || 'audio/mpeg',
      originalType: originalMimeType || 'unknown',
      estimatedSize: estimatedSize || 'unknown',
      isChunked: isChunked || false,
      chunkInfo: chunkInfo ? `${chunkInfo.index + 1}/${chunkInfo.total}` : 'N/A',
      base64Length: cleanedBase64.length,
      execTimeSeconds: ((Date.now() - startTime) / 1000).toFixed(1),
      timestamp: new Date().toISOString()
    });

    // Calculate base64 size
    const base64Size = cleanedBase64.length * 0.75; // Approximate actual size in bytes
    const MAX_SIZE = 25 * 1024 * 1024; // 25MB limit (OpenAI's Whisper API has a 25MB limit)
    
    if (base64Size > MAX_SIZE) {
      console.error(`File too large for OpenAI API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit`);
      throw new Error(`Audio file too large for OpenAI's Whisper API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit. The file was compressed but is still too large.`);
    }

    // Log compression results
    console.log(`Audio file size: ${Math.round(base64Size / 1024 / 1024)}MB, exec time so far: ${((Date.now() - startTime) / 1000).toFixed(1)}s`);

    // Step 1: Get transcription from Whisper with auto-language detection
    console.log('Starting transcription with Whisper at', new Date().toISOString());
    const whisperResult = await transcribeWithWhisper(cleanedBase64, fileType);
    console.log('Whisper transcription completed at', new Date().toISOString(), `(${((Date.now() - startTime) / 1000).toFixed(1)}s elapsed)`);
    console.log(`Detected language: ${whisperResult.language || 'unknown'}`);
    
    // Detect if the transcription is in Hebrew or another RTL language
    const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
    const isRTL = rtlRegex.test(whisperResult.text);
    console.log(`Detected ${isRTL ? 'RTL' : 'LTR'} language in transcription`);

    // For chunked processing, we skip the summary generation and return just the transcription
    if (isChunked) {
      console.log(`Returning transcription only for chunk ${chunkInfo?.index + 1}/${chunkInfo?.total}, exec time: ${((Date.now() - startTime) / 1000).toFixed(1)}s`);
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
    console.log('Summary generation completed at', new Date().toISOString(), `(${((Date.now() - startTime) / 1000).toFixed(1)}s elapsed)`);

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
