import React, { useRef, useEffect } from 'react';
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import CloudConvertKeyError from './CloudConvertKeyError';
import JobErrorDetails from './JobErrorDetails';
import SelectedFileInfo from './SelectedFileInfo';
import CompressionModal from './CompressionModal';
import { useFileUpload } from '@/hooks/useFileUpload';

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ 
  profile, 
  isProcessing, 
  isRecording,
  onClose 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const {
    isUploading,
    isCheckingApiKey,
    apiKeyValid,
    processingStatus,
    selectedFile,
    conversionProgress,
    errorDetails,
    keyInfo,
    errorStatusCode,
    jobErrorDetails,
    checkApiKey,
    handleFileChange,
    handleUpload,
    setSelectedFile,
    // Compression modal
    showCompressionModal,
    fileNeedingCompression,
    handleCompressionComplete,
    closeCompressionModal,
  } = useFileUpload(profile, onClose);

  // Check CloudConvert API key on component mount
  useEffect(() => {
    checkApiKey();
  }, []);

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-medium mb-2 dark:text-white">Upload Audio or Video File</h3>
        <p className="text-sm text-gray-500 dark:text-gray-300 mb-4">
          Upload an audio or video file to transcribe and summarize. Supports MP3, WAV, M4A, OGG, MP4, MOV, and more.
          <span className="text-amber-600 font-medium">Files over 60MB will be compressed in your browser before upload.</span>
        </p>
        
        {isCheckingApiKey ? (
          <div className="text-sm text-amber-600 dark:text-amber-400 mb-4">
            Checking CloudConvert API key configuration...
          </div>
        ) : apiKeyValid === false ? (
          <CloudConvertKeyError 
            errorDetails={errorDetails}
            keyInfo={keyInfo}
            errorStatusCode={errorStatusCode}
          />
        ) : null}
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="audio/*,video/*"
          className="hidden"
          disabled={isProcessing || isRecording || isUploading || apiKeyValid === false}
        />
        
        <div className="flex flex-col sm:flex-row gap-3">
          <FileUploaderButton
            onClick={handleButtonClick}
            isDisabled={isProcessing || isRecording || isUploading || apiKeyValid === false}
            isUploading={isUploading}
            processingMessage={processingStatus}
            progress={isUploading ? conversionProgress : undefined}
            text="Select File"
          />
          
          <button
            onClick={handleUpload}
            disabled={!selectedFile || isProcessing || isRecording || isUploading || apiKeyValid === false}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-hover transition-colors"
          >
            {isUploading ? "Processing..." : "Upload & Process"}
          </button>
        </div>
        
        <SelectedFileInfo file={selectedFile} />
        
        <JobErrorDetails 
          errorDetails={!isUploading ? errorDetails : null}
          jobErrorDetails={jobErrorDetails}
        />

        {selectedFile && selectedFile.size > 20 * 1024 * 1024 && (
          <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded-md text-amber-700 text-sm dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-400">
            <strong>Note:</strong> This file is relatively large ({(selectedFile.size / 1024 / 1024).toFixed(1)}MB).
            Larger files may take longer to process. The file will be compressed and converted to MP3 format
            before processing to optimize for quality and size.
          </div>
        )}
      </div>

      {/* Compression Modal for large files */}
      <CompressionModal
        isOpen={showCompressionModal}
        onClose={closeCompressionModal}
        file={fileNeedingCompression}
        onCompressionComplete={handleCompressionComplete}
        maxSizeMB={60}
      />
    </div>
  );
};

export default FileUploader;
