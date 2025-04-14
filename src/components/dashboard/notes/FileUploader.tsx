
import React, { useRef, useEffect } from 'react';
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import CloudConvertKeyError from './CloudConvertKeyError';
import JobErrorDetails from './JobErrorDetails';
import SelectedFileInfo from './SelectedFileInfo';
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
    setSelectedFile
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
        <h3 className="text-lg font-medium mb-2 dark:text-white">Upload Audio File</h3>
        <p className="text-sm text-gray-500 dark:text-gray-300 mb-4">
          Upload an audio file to transcribe and summarize. <span className="text-amber-600 font-medium">Files should be under 100MB for best results.</span>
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
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-colors"
          >
            {isUploading ? "Processing..." : "Upload & Process"}
          </button>
        </div>
        
        <SelectedFileInfo file={selectedFile} />
        
        <JobErrorDetails 
          errorDetails={!isUploading ? errorDetails : null}
          jobErrorDetails={jobErrorDetails}
        />

        {selectedFile && (
          <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded-md text-amber-700 text-sm">
            <strong>Note:</strong> This file is {(selectedFile.size / 1024 / 1024).toFixed(1)}MB. 
            {selectedFile.size > 80 * 1024 * 1024 ? (
              <span className="font-bold"> This file is very large and may take significantly longer to process or might fail. Consider using a smaller file if possible.</span>
            ) : selectedFile.size > 40 * 1024 * 1024 ? (
              <span> This file is relatively large. Larger files may take longer to process.</span>
            ) : (
              <span> The file will be compressed and converted to MP3 format before processing to optimize for quality and size.</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploader;
