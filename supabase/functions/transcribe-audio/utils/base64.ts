
/**
 * Validates, cleans, and pads a base64 string
 * @param base64Data Base64 encoded data
 * @returns Padded and cleaned base64 string
 */
export function validateAndCleanBase64(base64Data: string): string {
  // Clean up the base64 string
  const base64Clean = base64Data.replace(/[\n\r\s]/g, '');
  
  console.log('Cleaned base64 string:', {
    length: base64Clean.length,
    start: base64Clean.substring(0, 100),
    end: base64Clean.substring(base64Clean.length - 100)
  });

  // Add padding if necessary
  const padding = base64Clean.length % 4;
  const paddedBase64 = padding ? 
    base64Clean.padEnd(base64Clean.length + (4 - padding), '=') : 
    base64Clean;

  // Test base64 decoding
  try {
    const decodedSize = atob(paddedBase64).length;
    console.log('Successfully converted base64 to binary, size:', decodedSize);
  } catch (e) {
    console.error('Base64 decoding error:', e);
    throw new Error(`Invalid base64 encoding: ${e.message}`);
  }

  return paddedBase64;
}
