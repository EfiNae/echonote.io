
import { corsHeaders } from './corsHeaders.ts';

/**
 * Creates a standardized error response
 */
export const createErrorResponse = (error: Error | unknown, statusCode = 500) => {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error';
  
  console.error('Error in check-job-status function:', error);
  
  return new Response(
    JSON.stringify({
      success: false,
      error: errorMessage || 'Unknown error',
      timestamp: new Date().toISOString()
    }),
    { status: statusCode, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
};
