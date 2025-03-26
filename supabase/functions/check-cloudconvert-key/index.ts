
// A simple edge function to check if the CloudConvert API key is configured correctly
import { serve } from "https://deno.land/std@0.208.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('check-cloudconvert-key function invoked');
    
    // Check if CloudConvert API key is available
    const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');
    if (!CLOUDCONVERT_API_KEY) {
      console.error('CLOUDCONVERT_API_KEY is not set in environment variables');
      throw new Error('CloudConvert API key is not configured');
    }
    
    // Log first and last 10 chars of API key for debugging (safe parts of JWT)
    const keyLength = CLOUDCONVERT_API_KEY.length;
    const keyPreview = `${CLOUDCONVERT_API_KEY.substring(0, 10)}...${CLOUDCONVERT_API_KEY.substring(keyLength - 10)}`;
    console.log(`CloudConvert API key present (${keyLength} chars): ${keyPreview}`);
    
    // Check if it's a JWT token (should start with "eyJ")
    if (!CLOUDCONVERT_API_KEY.startsWith('eyJ')) {
      console.warn('WARNING: CloudConvert API key does not appear to be a valid JWT token');
      return new Response(
        JSON.stringify({
          success: false,
          error: "API key does not appear to be a valid JWT token. It should start with 'eyJ'",
          keyInfo: {
            format: "INCORRECT",
            length: keyLength,
            preview: keyPreview
          }
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Make a simple API call to test the key (fetching account information)
    console.log('Sending request to CloudConvert API to verify key');
    const response = await fetch('https://api.cloudconvert.com/v2/users/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`
      }
    });
    
    console.log('CloudConvert API response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('CloudConvert API error:', errorText);
      
      let errorMessage = `CloudConvert API error: ${response.status}`;
      try {
        // Try to parse the error message if it's JSON
        const errorJson = JSON.parse(errorText);
        if (errorJson.message) {
          errorMessage = `CloudConvert API error: ${errorJson.message}`;
        }
      } catch (e) {
        // If parsing fails, use the raw error text (truncated if too long)
        errorMessage = `CloudConvert API error: ${errorText.substring(0, 100)}${errorText.length > 100 ? '...' : ''}`;
      }
      
      if (response.status === 403) {
        errorMessage = 'CloudConvert API key has insufficient permissions';
      } else if (response.status === 401) {
        errorMessage = 'CloudConvert API authentication failed - invalid API key';
      }
      
      return new Response(
        JSON.stringify({
          success: false,
          error: errorMessage,
          statusCode: response.status,
          keyInfo: {
            format: "JWT",
            length: keyLength,
            preview: keyPreview
          }
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const accountData = await response.json();
    
    return new Response(
      JSON.stringify({
        success: true,
        message: 'CloudConvert API key is valid',
        accountInfo: {
          id: accountData.data.id,
          username: accountData.data.username,
          email: accountData.data.email,
          createdAt: accountData.data.created_at
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in check-cloudconvert-key function:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
