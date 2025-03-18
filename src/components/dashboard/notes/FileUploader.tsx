
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { MAX_FILE_SIZE, handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';
import { Progress } from "@/components/ui/progress";

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader = ({ profile, isProcessing, isRecording, onClose }: FileUploaderProps) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [processingStage, setProcessingStage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [chunkedProcessing, setChunkedProcessing] = useState<boolean>(false);
  const [currentChunk, setCurrentChunk] = useState<number>(0);
  const [totalChunks, setTotalChunks] = useState<number>(0);

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Maximum file size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`,
      });
      return false;
    }

    // Accept both audio and video files
    const isAudioFile = file.type.startsWith('audio/');
    const isVideoFile = file.type.startsWith('video/');
    
    if (!isAudioFile && !isVideoFile) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please upload an audio or video file",
      });
      return false;
    }

    if (!profile?.user_type || !profile?.field) {
      toast({
        variant: "destructive",
        title: "Profile incomplete",
        description: "Please complete your profile before uploading files",
      });
      return false;
    }

    return true;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !profile) return;

    setErrorDetails(null);
    setProcessingStage(null);
    setProgress(0);
    setChunkedProcessing(false);
    setCurrentChunk(0);
    setTotalChunks(0);
    
    console.log('File upload started:', {
      name: file.name,
      type: file.type,
      size: `${(file.size / 1024 / 1024).toFixed(2)}MB`
    });

    if (!validateFile(file)) return;

    setIsUploading(true);
    
    try {
      // Provide clear feedback to user on current stage
      setProcessingStage("Converting file to MP3...");
      setProgress(10);
      
      toast({
        title: "Processing file",
        description: "Your file is being converted to MP3 format...",
      });

      try {
        // Process the file
        setProcessingStage("Transcribing audio...");
        setProgress(30);
        
        const transcriptionPromise = handleFileTranscription(file, profile);
        
        // Set up event listeners for chunked processing updates
        window.addEventListener('chunked-processing-update', ((event: CustomEvent) => {
          setChunkedProcessing(true);
          setCurrentChunk(event.detail.currentChunk);
          setTotalChunks(event.detail.totalChunks);
          setProgress(30 + Math.floor((event.detail.currentChunk / event.detail.totalChunks) * 40));
          setProcessingStage(`Processing chunk ${event.detail.currentChunk} of ${event.detail.totalChunks}`);
        }) as EventListener);
        
        const { transcription, summary, language, isRTL } = await transcriptionPromise;
        
        window.removeEventListener('chunked-processing-update', (() => {}) as EventListener);
        
        setProcessingStage("Creating note...");
        setProgress(80);
        console.log(`Creating note with detected language: ${language || 'unknown'}, isRTL: ${isRTL}`);
        
        await createNote(profile, transcription, summary, "audio/mpeg", language); // Pass language info
        
        setProcessingStage("Complete!");
        setProgress(100);

        toast({
          title: "Note created!",
          description: `Your file has been converted, transcribed and summarized in ${language || 'the detected language'}.`,
        });

        // Wait a moment to show the completion state before closing
        setTimeout(() => {
          onClose();
        }, 1000);
      } catch (error: any) {
        console.error('Error processing file:', error);
        
        // Extract the detailed error message
        let errorMessage = error.message || "An unexpected error occurred";
        
        // Try to extract more detailed error from nested structure if available
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (typeof error.error === 'string') {
          errorMessage = error.error;
        }
        
        setErrorDetails(errorMessage);
        setProcessingStage("Error occurred");
        setProgress(0);
        
        toast({
          variant: "destructive",
          title: "Error processing file",
          description: "Check the detailed error message below for more information.",
        });
      }
    } finally {
      setIsUploading(false);
      
      // Clear the input so the user can select the same file again if needed
      const fileInput = document.getElementById('file-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    }
  };

  return (
    <div className="relative">
      <FileUploaderButton
        isDisabled={isProcessing || isRecording || isUploading}
        isUploading={isUploading}
        onClick={() => document.getElementById('file-upload')?.click()}
      />
      
      {(isUploading || progress > 0) && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{processingStage || "Processing..."}</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
          
          {chunkedProcessing && (
            <p className="text-xs text-gray-500 mt-2 text-center">
              Processing large file: Chunk {currentChunk} of {totalChunks}
            </p>
          )}
        </div>
      )}
      
      {errorDetails && (
        <div className="mt-4 p-2 bg-red-50 border border-red-100 rounded text-xs text-red-700 max-h-32 overflow-y-auto">
          <p className="font-semibold">Error details:</p>
          <p className="break-words whitespace-pre-wrap">{errorDetails}</p>
        </div>
      )}
      
      <input
        type="file"
        id="file-upload"
        accept="audio/*,video/*"
        onChange={handleFileUpload}
        className="hidden"
        disabled={isProcessing || isRecording || isUploading}
      />
    </div>
  );
};

export default FileUploader;
