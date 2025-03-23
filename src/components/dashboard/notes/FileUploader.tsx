
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { MAX_FILE_SIZE, handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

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
  const [uploadProgress, setUploadProgress] = useState<number>(0);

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
    setUploadProgress(0);
    
    console.log('File upload started:', {
      name: file.name,
      type: file.type,
      size: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
      timestamp: new Date().toISOString()
    });

    if (!validateFile(file)) return;

    setIsUploading(true);
    
    try {
      // Provide clear feedback to user on current stage
      setProcessingStage("Converting file with CloudConvert...");
      
      toast({
        title: "Processing file",
        description: "Your file is being prepared for conversion...",
      });

      try {
        // Start progress simulation
        startProgressSimulation();
        
        // Process the file using proxy approach to avoid CORS issues
        const { transcription, summary, language, isRTL } = await Promise.race([
          handleFileTranscription(file, profile),
          new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error("Request timed out after 90 seconds. The service might be unavailable or the file is too large.")), 90000);
          })
        ]);
        
        // Success - set progress to 100%
        setUploadProgress(100);
        
        setProcessingStage("Creating note...");
        console.log(`Creating note with detected language: ${language || 'unknown'}, isRTL: ${isRTL}`);
        
        await createNote(profile, transcription, summary, "audio/mpeg", language); // Pass language info
        
        setProcessingStage("Complete!");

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
        
        // Special handling for CORS-related errors
        if (errorMessage.includes('Failed to fetch')) {
          errorMessage = "The file conversion service is currently unavailable. This could be due to CORS restrictions or network issues. Please try again later or contact support.";
        }
        
        setErrorDetails(errorMessage);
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

  // Simulate progress for better user experience
  const startProgressSimulation = () => {
    const totalSteps = 20;
    let currentStep = 0;
    
    const interval = setInterval(() => {
      currentStep++;
      // Calculate progress with a curve that slows down as it approaches 90%
      const progress = Math.min(90, Math.floor((currentStep / totalSteps) * 100 * (1 - (currentStep / totalSteps) * 0.3)));
      setUploadProgress(progress);
      
      if (currentStep >= totalSteps) {
        clearInterval(interval);
      }
    }, 2000); // Update every 2 seconds
    
    // Store the interval ID so we can clear it if needed
    return interval;
  };

  return (
    <div className="relative">
      <FileUploaderButton
        isDisabled={isProcessing || isRecording || isUploading}
        isUploading={isUploading}
        onClick={() => document.getElementById('file-upload')?.click()}
      />
      
      {processingStage && (
        <div className="mt-2">
          <p className="text-xs text-gray-500 mt-1 text-center">
            {errorDetails ? 'Processing failed' : processingStage}
          </p>
          
          {isUploading && !errorDetails && (
            <div className="w-full h-2 bg-gray-200 rounded-full mt-2">
              <div 
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              ></div>
              <p className="text-xs text-gray-500 text-center mt-1">{uploadProgress}%</p>
            </div>
          )}
        </div>
      )}
      
      {errorDetails && (
        <div className="mt-2">
          <Alert variant="destructive">
            <AlertTitle>Error details</AlertTitle>
            <AlertDescription className="max-h-32 overflow-y-auto break-words whitespace-pre-wrap text-xs">
              {errorDetails}
            </AlertDescription>
          </Alert>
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
