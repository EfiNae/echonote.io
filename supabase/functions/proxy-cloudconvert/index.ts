
// Import necessary modules for Deno
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

// CORS headers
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
    console.log('[proxy-cloudconvert] Function invoked at:', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('[proxy-cloudconvert] Request body successfully parsed');
    } catch (err) {
      console.error('[proxy-cloudconvert] Error parsing request body:', err);
      throw new Error(`Invalid request body format: ${err.message}`);
    }
    
    const { signedUrl } = body || {};
    
    if (!signedUrl) {
      console.error('[proxy-cloudconvert] No signed URL provided in request');
      throw new Error('No signed URL provided');
    }

    console.log('[proxy-cloudconvert] Proxying request to CloudConvert:', {
      signedUrlPrefix: signedUrl.substring(0, 30) + '...',
      signedUrlLength: signedUrl.length
    });

    // Use fetch with appropriate settings for accessing CloudConvert
    const response = await fetch(signedUrl, {
      method: 'GET',
      headers: {
        'Accept': '*/*',
        'User-Agent': 'EchoNote-App/1.0'
      }
    });

    if (!response.ok) {
      console.error('[proxy-cloudconvert] Error response from CloudConvert:', response.status, response.statusText);
      let errorText = await response.text();
      throw new Error(`Failed to fetch from CloudConvert: ${response.status} ${response.statusText}. Response: ${errorText.substring(0, 200)}`);
    }

    // Get the data as text (assuming it's a base64 string)
    const convertedFile = await response.text();
    
    console.log('[proxy-cloudconvert] Successfully fetched file from CloudConvert:', {
      responseSize: convertedFile.length,
      timestamp: new Date().toISOString()
    });

    // Return the base64 data
    return new Response(
      JSON.stringify({
        success: true,
        convertedFile: convertedFile
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );
    
  } catch (error) {
    console.error('[proxy-cloudconvert] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `Proxy request failed: ${error.message || 'Unknown error'}`,
        stack: error.stack,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
