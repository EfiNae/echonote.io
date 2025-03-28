
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Import our utility modules
import { corsHeaders } from './utils/corsHeaders.ts';
import { createErrorResponse } from './utils/errorHandler.ts';
import { validateApiKey } from './services/cloudConvertService.ts';
import { handleClientSideProcessing } from './handlers/clientSideHandler.ts';
import { handleServerSideProcessing } from './handlers/serverSideHandler.ts';

// Create a Supabase client with the service role key for storage access
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('convert-audio function invoked');
    
    // Verify CloudConvert API key is available and log partial key for debugging
    const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');
    validateApiKey(CLOUDCONVERT_API_KEY);
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed', {
        filePath: body?.filePath,
        fileName: body?.fileName,
        fileType: body?.fileType,
        fileSize: body?.fileSize,
        processingMode: body?.processingMode || 'client'
      });
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { filePath, fileName, fileType, fileSize, processingMode = 'client' } = body || {};
    
    // Log incoming file metadata
    console.log(`Incoming file details: name=${fileName || 'unknown'}, type=${fileType || 'unknown'}, size=${fileSize ? (fileSize / 1024 / 1024).toFixed(2) + ' MB' : 'unknown'}`);
    
    // Client-side processing (direct upload to CloudConvert from browser)
    if (processingMode === 'client') {
      return await handleClientSideProcessing(
        CLOUDCONVERT_API_KEY,
        fileName,
        fileType,
        fileSize
      );
    } 
    // Server-side processing (using Supabase storage)
    else if (processingMode === 'storage' && filePath) {
      return await handleServerSideProcessing(
        CLOUDCONVERT_API_KEY,
        supabaseAdmin,
        filePath,
        fileName
      );
    } else {
      throw new Error('Invalid processing mode or missing file path');
    }
    
  } catch (error) {
    return createErrorResponse(error);
  }
});
