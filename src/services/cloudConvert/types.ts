
// Types for the CloudConvert services

export interface AudioConversionResult {
  success: boolean;
  jobId?: string;
  uploadUrl?: string;
  uploadParameters?: Record<string, string>;
  error?: string;
}

export interface FileUploadResult {
  success: boolean;
  error?: string;
}

export interface JobStatusResult {
  success: boolean;
  status?: string;
  complete?: boolean;
  downloadUrl?: string;
  error?: boolean;
  errorDetails?: Array<{operation: string, errors: string}>;
}

export interface DownloadResult {
  success: boolean;
  file?: File;
  error?: string;
}

export interface ApiKeyCheckResult {
  success: boolean;
  accountInfo?: any;
  error?: string;
  keyInfo?: any;
  statusCode?: number;
}
