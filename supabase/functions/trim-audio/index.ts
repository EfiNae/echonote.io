
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert configuration
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('trim-audio function invoked at:', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed:', body);
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { fileName, fileType, fileSize, startTime, endTime } = body || {};
    
    if (!fileName || !fileType) {
      console.error('Missing file information in request');
      throw new Error('File name and type are required');
    }

    if (startTime === undefined || endTime === undefined) {
      console.error('Missing start or end time');
      throw new Error('Start time and end time are required');
    }

    // Calculate duration
    const duration = endTime - startTime;
    if (duration <= 0) {
      throw new Error('End time must be greater than start time');
    }

    console.log('Processing audio trimming request:', {
      fileName: fileName,
      fileType: fileType,
      fileSize: `${(fileSize / 1024 / 1024).toFixed(2)}MB`,
      startTime: `${startTime}s`,
      endTime: `${endTime}s`,
      duration: `${duration}s`
    });

    // Verify API key exists
    if (!CLOUDCONVERT_API_KEY) {
      console.error('CloudConvert API key is missing or invalid');
      throw new Error('CloudConvert API key is not configured');
    }

    try {
      // Generate a direct URL for CloudConvert
      const directUrl = `https://s.cloudconvert.com/${CLOUDCONVERT_API_KEY}`;
      
      console.log('Generated direct CloudConvert URL for trimming');

      return new Response(
        JSON.stringify({
          success: true,
          message: "Direct CloudConvert URL generated for trimming",
          directUrl: directUrl,
          segmentInfo: {
            startTime,
            endTime
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (fetchError) {
      console.error('Error generating CloudConvert URL:', fetchError);
      throw new Error(`CloudConvert URL error: ${fetchError.message}`);
    }
    
  } catch (error) {
    console.error('Error in trim-audio function:', error);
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
