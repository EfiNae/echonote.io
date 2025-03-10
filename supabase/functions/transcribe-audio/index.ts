
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// OpenAI API Key
const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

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

    if (!OPENAI_API_KEY) {
      console.error('OpenAI API key not configured');
      throw new Error('OpenAI API key not configured');
    }

    // Log user context for debugging
    console.log('User context received:', JSON.stringify(userContext, null, 2));

    console.log('Processing audio transcription request:', {
      fileType: fileType || 'audio/mpeg',
      originalType: originalMimeType || 'unknown',
      userContextPresent: !!userContext,
      estimatedSize: estimatedSize || 'unknown'
    });

    // Calculate base64 size - removed the arbitrary 24MB limit
    const base64Size = audioData.length * 0.75; // Approximate actual size in bytes
    const MAX_SIZE = 25 * 1024 * 1024; // 25MB limit (OpenAI's Whisper API has a 25MB limit)
    
    if (base64Size > MAX_SIZE) {
      console.error(`File too large for OpenAI API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit`);
      throw new Error(`Audio file too large for OpenAI's Whisper API: ${Math.round(base64Size / 1024 / 1024)}MB exceeds ${Math.round(MAX_SIZE / 1024 / 1024)}MB limit. The file was compressed but is still too large.`);
    }

    // Log compression results
    console.log(`Audio file size after compression: ${Math.round(base64Size / 1024 / 1024)}MB`);

    // Create a blob from the Base64 data
    const binaryString = atob(audioData);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Create form data for the OpenAI API request
    const formData = new FormData();
    formData.append('file', new Blob([bytes], { type: fileType }), 'audio.mp3');
    formData.append('model', 'whisper-1');
    formData.append('response_format', 'json');
    
    console.log('Sending request to OpenAI Whisper API');
    
    // Make request to OpenAI Whisper API
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: formData
    });

    if (!whisperResponse.ok) {
      const whisperError = await whisperResponse.text();
      console.error('OpenAI Whisper API error:', whisperError);
      throw new Error(`OpenAI Whisper API error: ${whisperError}`);
    }

    const whisperResult = await whisperResponse.json();
    console.log('Transcription successful, text length:', whisperResult.text.length);

    // Process topics correctly whether it's a string or an array
    let topicsText = '';
    if (userContext && userContext.topics) {
      if (Array.isArray(userContext.topics)) {
        topicsText = userContext.topics.join(', ');
      } else if (typeof userContext.topics === 'string') {
        topicsText = userContext.topics;
      }
    }

    // Prepare the system prompt for summarization
    const systemPrompt = userContext 
      ? `You are an AI note-taking assistant designed to help ${userContext.userType === 'student' ? 'students' : 'professionals'} in the field of ${userContext.field || 'their work'}. 
        Your task is to provide a clear, well-structured summary of the following transcription.
        Focus specifically on ${topicsText || 'the main topics'}.
        Format your summary with proper headings, bullet points, and paragraphs.
        Include all key information, dates, numbers, and action items mentioned.`
      : `You are an AI note-taking assistant. Summarize the following transcription into clear, well-structured notes.
        Format with proper headings, bullet points, and paragraphs.
        Include all key information, dates, numbers, and action items mentioned.`;

    // Split the transcription into chunks if it's long to avoid context length issues
    const MAX_CHUNK_LENGTH = 14000; // Characters per chunk (OpenAI can handle about 16K tokens)
    const transcription = whisperResult.text;
    
    let summary = '';
    
    if (transcription.length > MAX_CHUNK_LENGTH) {
      console.log('Transcription is long, processing in chunks');
      
      // Process in chunks with overlap
      const chunks = [];
      let startIndex = 0;
      
      while (startIndex < transcription.length) {
        const endIndex = Math.min(startIndex + MAX_CHUNK_LENGTH, transcription.length);
        chunks.push(transcription.substring(startIndex, endIndex));
        startIndex += MAX_CHUNK_LENGTH - 500; // Overlap by 500 chars to maintain context
      }
      
      let chunkSummaries = [];
      
      for (let i = 0; i < chunks.length; i++) {
        console.log(`Processing chunk ${i+1}/${chunks.length}`);
        
        const message = {
          role: "system",
          content: `${systemPrompt}\n\nThis is part ${i+1} of ${chunks.length} of a longer transcription.`
        };
        
        const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo-16k',
            messages: [
              message,
              {
                role: "user", 
                content: chunks[i]
              }
            ],
            temperature: 0.3,
            max_tokens: 4000
          })
        });
        
        if (!chatResponse.ok) {
          const chatError = await chatResponse.text();
          console.error(`OpenAI Chat API error for chunk ${i+1}:`, chatError);
          throw new Error(`OpenAI Chat API error: ${chatError}`);
        }
        
        const result = await chatResponse.json();
        chunkSummaries.push(result.choices[0].message.content);
      }
      
      // If we have multiple summaries, combine them
      if (chunkSummaries.length > 1) {
        console.log('Combining multiple chunk summaries');
        
        const combinedSummary = chunkSummaries.join("\n\n--- Next Section ---\n\n");
        
        const finalChatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo-16k',
            messages: [
              {
                role: "system",
                content: `${systemPrompt}\n\nYou have been given summaries from different parts of a longer transcription. Combine these into a cohesive, well-structured final summary with no redundancy.`
              },
              {
                role: "user", 
                content: combinedSummary
              }
            ],
            temperature: 0.5,
            max_tokens: 4000
          })
        });
        
        if (!finalChatResponse.ok) {
          const finalChatError = await finalChatResponse.text();
          console.error('OpenAI Chat API error for final summary:', finalChatError);
          throw new Error(`OpenAI Chat API error: ${finalChatError}`);
        }
        
        const finalResult = await finalChatResponse.json();
        summary = finalResult.choices[0].message.content;
      } else {
        summary = chunkSummaries[0];
      }
    } else {
      // For shorter transcriptions, just use a single API call
      console.log('Processing transcription in a single request');
      
      const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: "system",
              content: systemPrompt
            },
            {
              role: "user", 
              content: transcription
            }
          ],
          temperature: 0.3,
          max_tokens: 2000
        })
      });
      
      if (!chatResponse.ok) {
        const chatError = await chatResponse.text();
        console.error('OpenAI Chat API error:', chatError);
        throw new Error(`OpenAI Chat API error: ${chatError}`);
      }
      
      const result = await chatResponse.json();
      summary = result.choices[0].message.content;
    }
    
    console.log('Summary generation complete, length:', summary.length);

    return new Response(
      JSON.stringify({
        success: true,
        transcription: transcription,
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
