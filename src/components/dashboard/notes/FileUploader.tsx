
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { MAX_FILE_SIZE, handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';
import { convertAudioFile } from '@/services/fileConversionService';
import { transcribeAudio } from '@/services/transcriptionService';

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
  const [detailedLogs, setDetailedLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    console.log(message);
    setDetailedLogs(prev => [...prev, `${new Date().toISOString().split('T')[1].split('.')[0]}: ${message}`]);
  };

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
    setDetailedLogs([]);
    
    addLog(`File upload started: ${file.name} (${file.type}, ${(file.size / 1024 / 1024).toFixed(2)}MB)`);

    if (!validateFile(file)) return;

    setIsUploading(true);
    
    try {
      // Provide clear feedback to user on current stage
      setProcessingStage("Uploading file to temporary storage...");
      
      toast({
        title: "Processing file",
        description: "Your file is being uploaded and processed. This may take a moment...",
      });

      try {
        // Convert and transcribe the file using our server-side approach
        setProcessingStage("Converting file to MP3...");
        addLog("Starting file conversion with server-side processing");
        
        const { processedBase64, processMimeType } = await convertAudioFile(file);
        addLog("File successfully converted to MP3");
        
        setProcessingStage("Transcribing audio...");
        addLog("Starting audio transcription with Whisper");
        
        const { transcription, summary } = await transcribeAudio(processedBase64, profile, processMimeType, file.type);
        addLog("Audio successfully transcribed and summarized");
        
        setProcessingStage("Creating note...");
        addLog("Saving note to database");
        
        await createNote(profile, transcription, summary, "audio/mpeg"); // Always MP3 after conversion
        addLog("Note successfully created");
        
        setProcessingStage("Complete!");

        toast({
          title: "Note created!",
          description: "Your file has been converted, transcribed and summarized.",
        });

        // Wait a moment to show the completion state before closing
        setTimeout(() => {
          onClose();
        }, 1000);
      } catch (error: any) {
        console.error('Error processing file:', error);
        addLog(`ERROR: ${error.message}`);
        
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
        <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded text-xs text-red-700 max-h-32 overflow-y-auto">
          <p className="font-semibold">Error details:</p>
          <p className="break-words whitespace-pre-wrap">{errorDetails}</p>
        </div>
      )}
      
      {detailedLogs.length > 0 && (
        <div className="mt-2 p-2 bg-gray-50 border border-gray-100 rounded text-xs text-gray-700 max-h-32 overflow-y-auto">
          <p className="font-semibold">Processing logs:</p>
          {detailedLogs.map((log, index) => (
            <p key={index} className="break-words whitespace-pre-wrap">{log}</p>
          ))}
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
