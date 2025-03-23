
// This file is kept for backward compatibility
// All functionality has been moved to fileConversionService.ts
export { blobToBase64 } from '@/utils/base64Utils';

// Dummy functions to maintain compatibility with existing code
export const uploadToCloudConvert = async () => {
  console.warn('uploadToCloudConvert is deprecated and no longer used');
};

export const downloadConvertedFile = async () => {
  console.warn('downloadConvertedFile is deprecated and no longer used');
  return '';
};
