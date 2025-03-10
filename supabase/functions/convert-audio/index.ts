
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('convert-audio function invoked')
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed');
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { fileData, fileName, fileType } = body || {};
    
    if (!fileData) {
      console.error('No file data provided in request');
      throw new Error('No file data provided');
    }

    console.log('Processing file request:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 'missing'
    });

    // Extract the base64 data if it includes the data URL prefix
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData;

    // Return the original file data without any conversion
    return new Response(
      JSON.stringify({
        success: true,
        message: "File processed successfully",
        convertedFile: base64Data,
        mimeType: fileType || 'audio/mpeg'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in convert-audio function:', error);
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
