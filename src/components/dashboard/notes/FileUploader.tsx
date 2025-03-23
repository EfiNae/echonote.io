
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
      setProcessingStage("Setting up CloudConvert job...");
      
      toast({
        title: "Processing file",
        description: "Your file is being prepared for conversion...",
      });

      try {
        // Process the file using direct CloudConvert URL approach
        setProcessingStage("Converting file to MP3 using direct URL...");
        
        // Add a timeout to detect when the Edge Function isn't responding
        const { transcription, summary, language, isRTL } = await Promise.race([
          handleFileTranscription(file, profile),
          new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error("Request to Edge Function timed out after 30 seconds. The service might be unavailable.")), 30000);
          })
        ]);
        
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
