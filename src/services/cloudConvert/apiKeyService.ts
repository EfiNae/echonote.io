
import { supabase } from '@/integrations/supabase/client';

/**
 * Checks the CloudConvert API key configuration
 * @returns An object containing the check status and any errors
 */
export const checkCloudConvertKey = async (): Promise<{
  success: boolean;
  accountInfo?: any;
  error?: string;
  keyInfo?: any;
  statusCode?: number;
}> => {
  try {
    console.log('Checking CloudConvert API key configuration');
    
    const { data, error } = await supabase.functions.invoke('check-cloudconvert-key');
    
    if (error) {
      console.error('Error calling check-cloudconvert-key function:', error);
      return {
        success: false,
        error: `CloudConvert key check failed: ${error.message}`,
        statusCode: error.status
      };
    }
    
    if (!data.success) {
      console.error('CloudConvert key check returned error:', data.error);
      return {
        success: false,
        error: data.error,
        keyInfo: data.keyInfo,
        statusCode: data.statusCode
      };
    }
    
    console.log('CloudConvert API key validated successfully:', data);
    
    return {
      success: true,
      accountInfo: data.accountInfo
    };
  } catch (error: any) {
    console.error('Error checking CloudConvert key:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred during CloudConvert API key check'
    };
  }
};
