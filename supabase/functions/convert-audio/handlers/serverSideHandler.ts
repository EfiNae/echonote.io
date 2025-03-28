
import { corsHeaders } from '../utils/corsHeaders.ts';
import { downloadFromStorage } from '../services/storageService.ts';
import { processServerSideConversion } from '../services/cloudConvertService.ts';

export const handleServerSideProcessing = async (
  apiKey: string,
  supabaseAdmin: any,
  filePath: string,
  fileName?: string
) => {
  console.log('Using server-side storage processing mode', { 
    filePath,
    bucket: 'temp_audio' 
  });
  
  try {
    // Download the file from Supabase storage
    const fileData = await downloadFromStorage(supabaseAdmin, filePath);
    
    // Process the server-side conversion
    const result = await processServerSideConversion(
      apiKey, 
      fileData, 
      fileName || 'unknown.file', 
      filePath, 
      supabaseAdmin
    );
    
    // Return the job ID for status checking
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in file processing:', error);
    throw new Error(`File processing failed: ${error.message || 'Unknown error'}`);
  }
};
