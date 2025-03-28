
// Types for the CloudConvert services

export type AudioConversionResult = {
  success: boolean;
  jobId?: string;
  uploadUrl?: string;
  uploadParameters?: Record<string, string>;
  error?: string;
}

export type FileUploadResult = {
  success: boolean;
  error?: string;
}

export type JobStatusResult = {
  success: boolean;
  status?: string;
  complete?: boolean;
  downloadUrl?: string;
  error?: boolean;
  errorDetails?: Array<{operation: string, errors: string}>;
  conversionInfo?: {
    inputSize?: number;
    outputSize?: number;
    compressionPercent?: number;
    bitrate?: string;
  };
}

export type DownloadResult = {
  success: boolean;
  file?: File;
  error?: string;
}

export type ApiKeyCheckResult = {
  success: boolean;
  accountInfo?: any;
  error?: string;
  keyInfo?: any;
  statusCode?: number;
}
