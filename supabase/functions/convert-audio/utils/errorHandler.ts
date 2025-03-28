
import { corsHeaders } from './corsHeaders.ts';

/**
 * Creates a standardized error response
 */
export const createErrorResponse = (error: Error | unknown, statusCode = 500) => {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error';
  
  console.error('Error in convert-audio function:', error);
  
  // Provide more helpful error message for common issues
  let finalErrorMessage = errorMessage;
  let finalStatusCode = statusCode;
  
  if (errorMessage.includes('CloudConvert API key has insufficient permissions')) {
    finalStatusCode = 403;
    finalErrorMessage = 'Your CloudConvert API key does not have the required permissions. Please visit https://app.cloudconvert.com/api/v2/keys and create a new API key with all necessary scopes (import/upload, export/url, convert).';
  } else if (errorMessage.includes('CloudConvert API authentication failed')) {
    finalStatusCode = 401;
    finalErrorMessage = 'Your CloudConvert API key is invalid. Please check or regenerate it at https://app.cloudconvert.com/api/v2/keys.';
  }
  
  return new Response(
    JSON.stringify({ 
      success: false, 
      error: finalErrorMessage,
      timestamp: new Date().toISOString()
    }),
    { 
      status: finalStatusCode, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  );
};
