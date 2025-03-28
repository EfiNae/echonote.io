
/**
 * Handles downloading files from Supabase storage
 */
export const downloadFromStorage = async (supabaseAdmin: any, filePath: string) => {
  console.log(`Downloading file from Supabase storage: bucket='temp_audio', path='${filePath}'`);
  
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
  
  return fileData;
};
