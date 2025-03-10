
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { MAX_FILE_SIZE, handleFileTranscription, createNote } from '@/services/fileUploadService';

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader = ({ profile, isProcessing, isRecording, onClose }: FileUploaderProps) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [conversionProgress, setConversionProgress] = useState<number | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [processingStage, setProcessingStage] = useState<string | null>(null);

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Maximum file size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`,
      });
      return false;
    }

    // Accept both audio and video files that CloudConvert can process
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
    
    console.log('File upload started:', {
      name: file.name,
      type: file.type,
      size: `${(file.size / 1024 / 1024).toFixed(2)}MB`
    });

    if (!validateFile(file)) return;

    setIsUploading(true);
    setConversionProgress(5); // Start with initial progress

    try {
      const isMp3 = file.type === 'audio/mp3' || file.type === 'audio/mpeg';
      
      setProcessingStage(isMp3 
        ? "Processing audio file..." 
        : "Converting to MP3 format...");
      
      toast({
        title: "Processing file",
        description: isMp3 
          ? "Audio file is being prepared for transcription..." 
          : "Converting your file to MP3 format using CloudConvert...",
      });

      // Simulate progress for better user experience
      const progressInterval = setInterval(() => {
        setConversionProgress(prev => {
          if (prev === null) return 5;
          // Increase progress gradually up to 85%
          return prev >= 85 ? 85 : prev + 3;
        });
      }, 2000);

      try {
        // Start file processing
        if (!isMp3) {
          setProcessingStage("Uploading to conversion service...");
        }
        
        const { transcription, summary } = await handleFileTranscription(file, profile);
        
        clearInterval(progressInterval);
        setConversionProgress(90);
        setProcessingStage("Creating note...");
        
        await createNote(profile, transcription, summary, file.type);
        
        setConversionProgress(100);
        setProcessingStage("Complete!");

        toast({
          title: "Note created!",
          description: "Your file has been transcribed and summarized.",
        });

        // Wait a moment to show the completion state before closing
        setTimeout(() => {
          onClose();
        }, 1000);
      } catch (error: any) {
        clearInterval(progressInterval);
        console.error('Error processing file:', error);
        
        // Extract the detailed error message
        let errorMessage = error.message || "An unexpected error occurred";
        
        // Try to extract more detailed error from nested structure if available
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (typeof error.error === 'string') {
          errorMessage = error.error;
        }
        
        // Set detailed error for display
        setErrorDetails(errorMessage);
        setConversionProgress(null);
        setProcessingStage("Error occurred");
        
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
      
      {conversionProgress !== null && (
        <div className="mt-2">
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div 
              className={`h-2.5 rounded-full transition-all duration-300 ${
                errorDetails ? 'bg-red-500' : 
                conversionProgress === 100 ? 'bg-green-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${conversionProgress}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-1 text-center">
            {errorDetails 
              ? 'Processing failed' 
              : (processingStage || (
                  conversionProgress < 100 
                    ? `Processing file (${conversionProgress}%)...` 
                    : 'Processing complete!'
                )
              )
            }
          </p>
        </div>
      )}
      
      {errorDetails && (
        <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded text-xs text-red-700 max-h-32 overflow-y-auto">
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
