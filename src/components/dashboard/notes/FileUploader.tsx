
import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Paperclip, AlertCircle } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { handleFileTranscription, MAX_FILE_SIZE } from '@/services/fileUploadService';
import { UserProfile } from '@/types/notes';
import ProcessingStatus from './ProcessingStatus';

interface FileUploaderProps {
  profile: UserProfile | undefined | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ profile, isProcessing, isRecording, onClose }) => {
  const { toast } = useToast();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingTitle, setProcessingTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: string; type: string; sizeInMB: number } | null>(null);

  // Set up an event listener for chunked processing updates
  useEffect(() => {
    const handleProcessingUpdate = (event: CustomEvent) => {
      const { currentChunk, totalChunks } = event.detail;
      const progress = (currentChunk / totalChunks) * 100;
      setProcessingProgress(progress);
      setProcessingTitle(`Processing audio chunk ${currentChunk}/${totalChunks}`);
    };

    window.addEventListener('chunked-processing-update', handleProcessingUpdate as EventListener);
    
    return () => {
      window.removeEventListener('chunked-processing-update', handleProcessingUpdate as EventListener);
    };
  }, []);

  const processFile = async (file: File) => {
    if (!profile) {
      toast({
        variant: "destructive",
        title: "Profile not loaded",
        description: "Please wait for your profile to load or try refreshing",
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setUploadError(`File size exceeds the maximum limit of ${MAX_FILE_SIZE / 1024 / 1024}MB.`);
      toast({
        variant: "destructive",
        title: "File too large",
        description: `File size exceeds the maximum limit of ${MAX_FILE_SIZE / 1024 / 1024}MB.`,
      });
      return;
    }

    try {
      setIsUploading(true);
      setUploadError(null);
      setProcessingTitle('Preparing file for upload');
      setProcessingProgress(5);
      
      // Calculate file size in MB for easier reference
      const fileSizeInMB = file.size / 1024 / 1024;
      
      // Display file info to the user
      setFileInfo({
        name: file.name,
        size: `${fileSizeInMB.toFixed(2)}MB`,
        type: file.type,
        sizeInMB: fileSizeInMB
      });
      
      toast({
        title: "File preparation",
        description: `Preparing ${file.name} (${fileSizeInMB.toFixed(2)}MB) for processing...`,
      });

      // For large files, update the processing title to set proper expectations
      if (fileSizeInMB > 20) {
        setProcessingTitle('Preparing large file - this may take several minutes');
        setProcessingProgress(10);
        
        // Provide more specific information based on file size
        if (fileSizeInMB > 50) {
          toast({
            title: "Very large file detected",
            description: "This file is extremely large and processing may take 10+ minutes. Please be patient.",
          });
        } else {
          toast({
            title: "Large file detected",
            description: "This file is quite large and may take several minutes to process. Please be patient.",
          });
        }
      } else {
        setProcessingTitle('Converting and preparing audio');
        setProcessingProgress(20);
      }
      
      console.log('Starting file processing:', {
        fileName: file.name,
        fileType: file.type,
        fileSize: `${fileSizeInMB.toFixed(2)}MB`,
        timestamp: new Date().toISOString()
      });
      
      // Estimate chunk count for UI feedback
      let estimatedChunks = 1;
      if (fileSizeInMB > 6 && fileSizeInMB <= 25) {
        estimatedChunks = Math.ceil(fileSizeInMB / 4);
      } else if (fileSizeInMB > 25) {
        estimatedChunks = Math.min(Math.ceil(fileSizeInMB / 2.5), 8);
      }
      
      if (estimatedChunks > 1) {
        setProcessingTitle(`File will be processed in approximately ${estimatedChunks} chunks`);
        setProcessingProgress(15);
      }
      
      // Process the file
      const { transcription, summary, language, isRTL } = await handleFileTranscription(
        file,
        profile
      );

      setProcessingProgress(100);
      setProcessingTitle('Processing complete');
      
      toast({
        title: "File processed",
        description: "Your file has been transcribed and summarized.",
      });
      
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (error: any) {
      console.error('File processing error:', error, {
        stack: error.stack,
        timestamp: new Date().toISOString()
      });
      
      // Provide more specific error messages for common issues
      let errorMessage = error.message || 'An error occurred while processing the file.';
      
      if (errorMessage.includes('timeout') || errorMessage.includes('socket hang up')) {
        errorMessage = 'The request timed out. The file may be too large for our system. Try compressing the file or splitting it into smaller segments.';
      } else if (errorMessage.includes('Empty request body') || errorMessage.includes('Invalid request body format')) {
        errorMessage = 'The system could not process your file due to size limitations. Please try a smaller file or compress this one.';
      } else if (errorMessage.includes('base64')) {
        errorMessage = 'The file format is not valid or could not be properly converted for processing.';
      }
      
      setUploadError(errorMessage);
      setProcessingProgress(0);
      
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: errorMessage,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      await processFile(file);
    }
  }, [profile, toast, onClose]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'audio/*': ['.mp3', '.wav', '.ogg', '.flac', '.m4a'],
      'video/*': ['.mp4', '.mov', '.webm']
    },
    maxSize: MAX_FILE_SIZE,
    disabled: isProcessing || isRecording || isUploading
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      await processFile(files[0]);
    }
  };

  return (
    <div className="border rounded-md p-4 flex flex-col items-center justify-center bg-gray-50">
      <div
        {...getRootProps()}
        className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-md cursor-pointer transition-colors ${
          isDragActive ? 'border-primary-500 bg-primary-50' : 'border-gray-300 bg-white hover:bg-gray-100'
        } ${isProcessing || isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} onChange={handleFileChange} />
        <Paperclip className="h-6 w-6 text-gray-400 mb-2" />
        <p className="text-sm text-gray-500">
          {isDragActive ? 'Drop the file here...' : 'Drag and drop a file, or click to select'}
        </p>
        <p className="text-xs text-gray-400">MP3, WAV, MP4, MOV - Max 100MB</p>
      </div>
      
      {fileInfo && (
        <div className="mt-2 w-full">
          <p className="text-sm text-gray-500">
            Processing: <span className="font-medium">{fileInfo.name}</span> ({fileInfo.size}, {fileInfo.type})
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {fileInfo.sizeInMB > 20 ? 
              fileInfo.sizeInMB > 50 ?
                "Very large files are split into chunks and may take 10+ minutes to process." :
                "Large files are split into chunks and may take several minutes to process." : 
              "Processing may take a few minutes."}
          </p>
        </div>
      )}
      
      <ProcessingStatus 
        title={processingTitle}
        progress={processingProgress}
        isVisible={(isUploading || processingProgress > 0) && processingProgress < 100}
        error={uploadError}
      />
    </div>
  );
};

export default FileUploader;
