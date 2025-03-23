
import { supabase } from '@/integrations/supabase/client';

/**
 * Sets up a new conversion job with CloudConvert using the signed URL approach
 */
export const setupCloudConvertJob = async (
  base64File: string,
  fileName: string,
  fileType: string
): Promise<{
  signedUrl: string;
  fileData: string;
}> => {
  console.log('Setting up CloudConvert job via signed URL approach...');
  console.log('File details:', {
    fileName: fileName,
    fileType: fileType,
    base64Length: base64File.length,
    estimatedSize: `${(base64File.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });
  
  // First check - ensure the base64 string is valid
  if (!base64File || base64File.length < 100) {
    throw new Error('Invalid base64 file data: file is empty or too small');
  }
  
  try {
    const startTime = Date.now();
    console.log('Invoking convert-audio Edge Function with request timestamp:', new Date().toISOString());
    
    // Extract base64 data if it includes the data URL prefix
    const cleanBase64 = base64File.includes('base64,') 
      ? base64File.split('base64,')[1] 
      : base64File;
    
    // Add timeout using Promise.race
    const functionPromise = supabase.functions.invoke('convert-audio', {
      body: {
        fileData: cleanBase64,
        fileName: fileName,
        fileType: fileType
      }
    });
    
    // Create a timeout promise for 60 seconds
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timed out after 60 seconds')), 60000);
    });
    
    // Race between the function call and the timeout
    const { data: conversionData, error: setupError } = await Promise.race([
      functionPromise,
      timeoutPromise.then(() => { 
        throw new Error('Timeout reached while setting up CloudConvert job'); 
      })
    ]) as any;
    
    const endTime = Date.now();
    
    console.log('Supabase convert-audio function response received:', {
      responseTime: `${endTime - startTime}ms`,
      success: !setupError,
      error: setupError ? setupError.message : null,
      dataReceived: !!conversionData,
      timestamp: new Date().toISOString()
    });

    if (setupError) {
      console.error('Error setting up CloudConvert job:', setupError);
      if (setupError.message) {
        console.error('Error message:', setupError.message);
      }
      if (setupError.context) {
        console.error('Error context:', setupError.context);
      }
      throw new Error(`Error setting up CloudConvert job: ${setupError.message || 'Unknown error'}`);
    }

    if (!conversionData) {
      console.error('No data received from convert-audio service');
      throw new Error('No response data received from conversion service');
    }

    console.log('Conversion response data structure:', {
      keys: Object.keys(conversionData),
      hasSignedUrl: !!conversionData.signedUrl,
      hasFileData: !!conversionData.fileData,
      signedUrlLength: conversionData.signedUrl ? conversionData.signedUrl.length : 0
    });

    if (!conversionData.signedUrl) {
      console.error('Invalid response from convert-audio service:', JSON.stringify(conversionData).substring(0, 200));
      throw new Error(`Invalid CloudConvert setup received: Missing required fields`);
    }

    console.log('CloudConvert signed URL created successfully:', {
      signedUrlPrefix: conversionData.signedUrl.substring(0, 30) + '...',
      signedUrlLength: conversionData.signedUrl.length,
      hasFileData: !!conversionData.fileData
    });

    return {
      signedUrl: conversionData.signedUrl,
      fileData: conversionData.fileData || ''
    };
  } catch (error: any) {
    console.error('Error in setupCloudConvertJob:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    
    // Add more detailed error messages for common issues
    if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
      throw new Error('Failed to connect to the Edge Function. This could be due to network connectivity issues, a timeout, or the Edge Function might be unavailable. Please try again in a few minutes.');
    }
    
    if (error.message?.includes('timed out')) {
      throw new Error('The request to the Edge Function timed out. This could be due to high server load or network issues. Please try again with a smaller file or at a later time.');
    }
    
    throw error;
  }
};
