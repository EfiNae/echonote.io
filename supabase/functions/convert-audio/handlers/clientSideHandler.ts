
import { createClientSideJob } from '../services/cloudConvertService.ts';
import { corsHeaders } from '../utils/corsHeaders.ts';

export const handleClientSideProcessing = async (
  apiKey: string,
  fileName: string,
  fileType: string,
  fileSize?: number
) => {
  console.log('Using client-side direct upload mode');
  
  // Extract file format from MIME type or file extension with fallback
  const fileFormat = fileType ? fileType.split('/')[1] || 'unknown' : 
                     fileName ? fileName.split('.').pop() || 'unknown' : 'unknown';
  
  console.log(`Detected file format: ${fileFormat}`);
  
  try {
    const result = await createClientSideJob(apiKey, fileName, fileFormat, fileSize);
    
    // Return the upload information to the client
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error creating CloudConvert job:', error);
    throw new Error(`Failed to create CloudConvert job: ${error.message || 'Unknown error'}`);
  }
};
