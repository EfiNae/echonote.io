
// This file is kept for backward compatibility
// All functionality has been moved to fileConversionService.ts

// Dummy functions to maintain compatibility with existing code
export const setupCloudConvertJob = async () => {
  console.warn('setupCloudConvertJob is deprecated and no longer used');
  return {
    jobId: '',
    uploadUrl: '',
    uploadFormData: {},
    fileData: ''
  };
};

export const checkCloudConvertJobStatus = async () => {
  console.warn('checkCloudConvertJobStatus is deprecated and no longer used');
  return '';
};
