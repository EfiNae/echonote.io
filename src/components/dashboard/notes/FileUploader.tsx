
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

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!profile) {
      toast({
        variant: "destructive",
        title: "Profile not loaded",
        description: "Please wait for your profile to load or try refreshing",
      });
      return;
    }

    const file = acceptedFiles[0];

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
      setProcessingProgress(10);
      
      toast({
        title: "Uploading file",
        description: "Your file is being uploaded and processed...",
      });

      // When processing the file
      setProcessingTitle('Converting and transcribing audio');
      setProcessingProgress(30);
      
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
      console.error('File processing error:', error);
      setUploadError(error.message || 'An error occurred while processing the file.');
      setProcessingProgress(0);
      
      // Provide more specific error messages for common issues
      let errorMessage = error.message;
      if (error.message.includes('timeout') || error.message.includes('socket hang up')) {
        errorMessage = 'The request timed out. The file may be too large or the server is busy. Try a shorter recording or compress the file.';
      }
      
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: errorMessage,
      });
    } finally {
      setIsUploading(false);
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
    if (!profile) {
      toast({
        variant: "destructive",
        title: "Profile not loaded",
        description: "Please wait for your profile to load or try refreshing",
      });
      return;
    }

    const file = (event.target.files as FileList)[0];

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
      setProcessingProgress(10);
      
      toast({
        title: "Uploading file",
        description: "Your file is being uploaded and processed...",
      });

      setProcessingTitle('Converting and transcribing audio');
      setProcessingProgress(30);
      
      // When processing the file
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
    } catch (error) {
      console.error('File processing error:', error);
      setUploadError((error as any).message || 'An error occurred while processing the file.');
      setProcessingProgress(0);
      
      // Provide more specific error messages for common issues
      let errorMessage = (error as any).message;
      if (errorMessage.includes('timeout') || errorMessage.includes('socket hang up')) {
        errorMessage = 'The request timed out. The file may be too large or the server is busy. Try a shorter recording or compress the file.';
      }
      
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: errorMessage,
      });
    } finally {
      setIsUploading(false);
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
