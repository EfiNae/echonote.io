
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
  uniqueId: string;
}> => {
  console.log('Setting up CloudConvert job via signed URL approach...');
  console.log('File details:', {
    fileName: fileName,
    fileType: fileType,
    base64Length: base64File.length,
    estimatedSize: `${(base64File.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });
  
  try {
    const startTime = Date.now();
    console.log('Invoking convert-audio Edge Function with request timestamp:', new Date().toISOString());
    
    // Add timeout using Promise.race
    const functionPromise = supabase.functions.invoke('convert-audio', {
      body: {
        fileData: base64File,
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
      hasUniqueId: !!conversionData.uniqueId,
      hasFileData: !!conversionData.fileData,
      signedUrlLength: conversionData.signedUrl ? conversionData.signedUrl.length : 0
    });

    if (!conversionData.signedUrl || !conversionData.uniqueId) {
      console.error('Invalid response from convert-audio service:', JSON.stringify(conversionData).substring(0, 200));
      throw new Error(`Invalid CloudConvert setup received: Missing required fields`);
    }

    console.log('CloudConvert signed URL created successfully:', {
      signedUrlPrefix: conversionData.signedUrl.substring(0, 30) + '...',
      signedUrlLength: conversionData.signedUrl.length,
      uniqueId: conversionData.uniqueId,
      hasFileData: !!conversionData.fileData
    });

    return {
      signedUrl: conversionData.signedUrl,
      fileData: conversionData.fileData,
      uniqueId: conversionData.uniqueId
    };
  } catch (error: any) {
    console.error('Error in setupCloudConvertJob:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    
    // If the error is from the Edge Function, provide additional context
    if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
      throw new Error('Failed to send a request to the Edge Function. This could be due to network connectivity issues, a timeout, or the Edge Function might be unavailable.');
    }
    throw error;
  }
};

/**
 * Checks if the converted file is ready for download
 * Uses the uniqueId (tag) to locate the job rather than a direct job ID
 */
export const checkCloudConvertJobStatus = async (
  uniqueId: string,
  maxAttempts: number = 45, // Increased from 30 to 45
  pollInterval: number = 3000 // Increased from 2000 to 3000
): Promise<string> => {
  console.log('Checking if converted file is ready:', { 
    uniqueId, 
    maxAttempts, 
    pollInterval,
    timestamp: new Date().toISOString()
  });
  const startTime = Date.now();
  let attemptCount = 0;
  
  while (attemptCount < maxAttempts) {
    attemptCount++;
    console.log(`Attempt ${attemptCount}/${maxAttempts} to check if file is ready...`);
    
    try {
      console.log(`Invoking check-job-status Edge Function for tag ${uniqueId}, attempt ${attemptCount}`);
      
      // Check if the file is ready for download with timeout
      const checkPromise = supabase.functions.invoke('check-job-status', {
        body: {
          tag: uniqueId  // Changed from jobId to tag
        }
      });
      
      // Create timeout promise for 20 seconds
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timed out after 20 seconds')), 20000);
      });
      
      // Race between the function call and the timeout
      const { data: statusData, error: statusError } = await Promise.race([
        checkPromise,
        timeoutPromise.then(() => { 
          throw new Error('Timeout reached while checking job status'); 
        })
      ]) as any;
      
      console.log(`Status check response (attempt ${attemptCount}):`, {
        success: !!statusData?.success,
        fileReady: !!statusData?.fileReady,
        status: statusData?.status || 'unknown',
        downloadUrl: statusData?.downloadUrl ? statusData.downloadUrl.substring(0, 20) + '...' : 'none',
        error: statusError ? statusError.message : null,
        timestamp: new Date().toISOString()
      });
      
      if (statusError) {
        console.error('Error checking file status:', statusError);
        console.error('Status error details:', {
          name: statusError.name,
          message: statusError.message,
          context: statusError.context
        });
        
        // Don't throw on error, just retry
        console.log(`Continuing to next check attempt despite error: ${statusError.message}`);
        await new Promise(resolve => setTimeout(resolve, pollInterval));
        continue;
      }
      
      if (statusData?.fileReady && statusData?.downloadUrl) {
        console.log('File is ready for download at:', statusData.downloadUrl.substring(0, 30) + '...');
        console.log('Total time elapsed for conversion:', `${(Date.now() - startTime) / 1000}s`);
        return statusData.downloadUrl;
      }
      
      // Wait before next attempt
      console.log(`File not ready yet (status: ${statusData?.status || 'unknown'}), waiting ${pollInterval}ms before next check...`);
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    } catch (error: any) {
      console.error(`Error in status check attempt ${attemptCount}:`, error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
      });
      
      // If this is not the last attempt, continue to the next one
      if (attemptCount < maxAttempts) {
        console.log(`Continuing to next check attempt despite error: ${error.message}`);
        await new Promise(resolve => setTimeout(resolve, pollInterval));
        continue;
      }
      
      throw error;
    }
  }
  
  console.error(`File not ready after ${maxAttempts} attempts (${(maxAttempts * pollInterval) / 1000}s)`);
  throw new Error(`File not ready after ${maxAttempts} attempts (${(maxAttempts * pollInterval) / 1000}s). The CloudConvert process might be taking too long or has stalled.`);
};
