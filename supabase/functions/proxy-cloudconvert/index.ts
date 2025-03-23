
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

    // Enhanced logging for debugging
    console.log('[proxy-cloudconvert] Starting fetch request to CloudConvert...');
    
    let response;
    try {
      // Use fetch with appropriate settings for accessing CloudConvert
      response = await fetch(signedUrl, {
        method: 'GET',
        headers: {
          'Accept': '*/*',
          'User-Agent': 'EchoNote-App/1.0'
        }
      });
    } catch (fetchError) {
      console.error('[proxy-cloudconvert] Network error during fetch:', fetchError);
      throw new Error(`Network error while fetching from CloudConvert: ${fetchError.message}`);
    }

    console.log('[proxy-cloudconvert] CloudConvert response status:', response.status, response.statusText);

    if (!response.ok) {
      console.error('[proxy-cloudconvert] Error response from CloudConvert:', response.status, response.statusText);
      let errorText = await response.text();
      console.error('[proxy-cloudconvert] Error response body:', errorText.substring(0, 500));
      throw new Error(`Failed to fetch from CloudConvert: ${response.status} ${response.statusText}. Response: ${errorText.substring(0, 200)}`);
    }

    // Get the data as text (assuming it's a base64 string)
    console.log('[proxy-cloudconvert] Reading response body...');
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
    
    // More detailed error logging
    let errorMessage = error.message || 'Unknown error';
    let errorStack = error.stack || 'No stack trace available';
    
    console.error('[proxy-cloudconvert] Error details:', {
      message: errorMessage,
      stack: errorStack,
      timestamp: new Date().toISOString()
    });
    
    // Enhanced, more specific error messages for the client
    let clientErrorMessage = errorMessage;
    
    if (errorMessage.includes('Failed to fetch')) {
      clientErrorMessage = 'The CloudConvert service could not be reached. This might be a temporary issue. Please try again in a few minutes.';
    } else if (errorMessage.includes('404')) {
      clientErrorMessage = 'The conversion resource was not found on CloudConvert. The conversion link may have expired.';
    } else if (errorMessage.includes('401') || errorMessage.includes('403')) {
      clientErrorMessage = 'Authentication error with CloudConvert. Please contact support with reference code: ' + new Date().toISOString();
    } else if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
      clientErrorMessage = 'The connection to CloudConvert timed out. This may be due to a large file or temporary network issues.';
    }
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `Proxy request failed: ${clientErrorMessage}`,
        errorCode: new Date().toISOString().replace(/[^0-9]/g, '').substring(0, 12),
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
