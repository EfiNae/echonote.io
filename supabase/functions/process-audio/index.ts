
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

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
    console.log('process-audio function invoked');
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed', {
        filePath: body?.filePath,
        fileType: body?.fileType,
        fileSize: body?.fileSize
      });
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { filePath, fileName, fileType } = body || {};
    
    if (!filePath) {
      console.error('No file path provided in request');
      throw new Error('No file path provided');
    }

    try {
      // Download the file from Supabase storage
      console.log('Downloading file from Supabase storage', { bucket: 'temp_audio', path: filePath });
      const { data: fileData, error: downloadError } = await supabaseAdmin
        .storage
        .from('temp_audio')
        .download(filePath);
        
      if (downloadError) {
        console.error('Error downloading file from storage:', downloadError);
        throw new Error(`Failed to download file from storage: ${downloadError.message}`);
      }
      
      if (!fileData) {
        console.error('No file data received from storage');
        throw new Error('Could not retrieve file data from storage');
      }
      
      console.log('File downloaded successfully from storage', { 
        fileSize: fileData.size,
        contentType: fileData.type
      });
      
      // Convert the file to base64
      const buffer = await fileData.arrayBuffer();
      const base64Data = base64Encode(new Uint8Array(buffer));
      
      console.log('File conversion complete', { 
        base64Length: base64Data.length,
        estimatedSize: `${(base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
      });
      
      // Clean up the temporary file from storage
      try {
        const { error: deleteError } = await supabaseAdmin
          .storage
          .from('temp_audio')
          .remove([filePath]);
        
        if (deleteError) {
          console.warn('Warning: Could not delete temporary file:', deleteError);
        } else {
          console.log('Temporary file deleted successfully');
        }
      } catch (cleanupError) {
        console.warn('Warning: Error during file cleanup:', cleanupError);
      }
      
      // Return the base64 data
      return new Response(
        JSON.stringify({
          success: true,
          message: "File processing complete",
          base64Data: base64Data
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
      
    } catch (error: any) {
      console.error('Error in file processing:', error);
      throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
    }
    
  } catch (error: any) {
    console.error('Error in process-audio function:', error);
    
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
