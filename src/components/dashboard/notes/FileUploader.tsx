
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { MAX_FILE_SIZE, MAX_WHISPER_SIZE, MAX_AUDIO_DURATION, handleFileTranscription, getAudioDuration } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';
import { Progress } from "@/components/ui/progress";
import { AlertCircle, Clock, Info } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { shouldSplitAudio, SEGMENT_LENGTH_SECONDS, calculateSegmentCount, formatTimeRange } from '@/utils/audioSplitter';
import { processLongAudio } from '@/services/segmentedAudioService';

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
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [showLongAudioWarning, setShowLongAudioWarning] = useState(false);
  const [currentSegment, setCurrentSegment] = useState<number | null>(null);
  const [totalSegments, setTotalSegments] = useState<number | null>(null);

  const validateFile = async (file: File): Promise<boolean> => {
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

    // Check duration
    try {
      const duration = await getAudioDuration(file);
      setAudioDuration(duration);
      
      if (duration > MAX_AUDIO_DURATION) {
        toast({
          variant: "destructive",
          title: "Audio too long",
          description: `Maximum duration is ${MAX_AUDIO_DURATION/60} minutes. Your audio is ${(duration/60).toFixed(1)} minutes.`,
        });
        return false;
      }
      
      // Check if we need to split the file
      if (shouldSplitAudio(duration)) {
        const segments = calculateSegmentCount(duration);
        setTotalSegments(segments);
        setShowLongAudioWarning(true);
        toast({
          title: "Long audio detected",
          description: `Your file is ${(duration/60).toFixed(1)} minutes long and will be processed in ${segments} segments. This may take up to ${segments * 3} minutes.`,
        });
      } else if (duration > 1800) { // 30 minutes
        setShowLongAudioWarning(true);
        toast({
          title: "Long audio detected",
          description: `Your file is ${(duration/60).toFixed(1)} minutes long. Processing may take several minutes.`,
        });
      }
    } catch (error) {
      console.error("Could not determine audio duration:", error);
      // Continue even if we couldn't check duration
    }

    // Show warning for large files
    if (file.size > MAX_WHISPER_SIZE) {
      toast({
        title: "Large file detected",
        description: "Your file will be compressed before processing. This may take longer than usual.",
      });
    }

    return true;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !profile) return;

    setErrorDetails(null);
    setProcessingStage(null);
    setProgress(0);
    setAudioDuration(null);
    setShowLongAudioWarning(false);
    setCurrentSegment(null);
    setTotalSegments(null);
    
    console.log('File upload started:', {
      name: file.name,
      type: file.type,
      size: `${(file.size / 1024 / 1024).toFixed(2)}MB`
    });

    const isValid = await validateFile(file);
    if (!isValid) return;

    setIsUploading(true);
    
    try {
      // Step 1: Check if we need to process in segments
      const duration = audioDuration as number;
      
      if (shouldSplitAudio(duration)) {
        // Process long audio file in segments
        setProcessingStage("Processing long audio in segments...");
        setProgress(10);
        
        toast({
          title: "Processing long audio",
          description: `Your ${(duration/60).toFixed(1)} minute file will be processed in ${calculateSegmentCount(duration)} segments.`,
        });
        
        // Process each segment
        const handleSegmentProgress = (segment: number, total: number, message: string) => {
          setCurrentSegment(segment);
          setTotalSegments(total);
          setProcessingStage(message);
          // Calculate overall progress: 10% for setup, 80% for segments, 10% for final processing
          const segmentProgress = (segment - 1) / total;
          setProgress(10 + Math.floor(segmentProgress * 80));
        };
        
        try {
          const { transcription, summary, language, isRTL } = await processLongAudio(
            file, 
            profile, 
            duration,
            handleSegmentProgress
          );
          
          // Step 3: Creating note
          setProgress(90);
          setProcessingStage("Creating note...");
          console.log(`Creating note with detected language: ${language || 'unknown'}, isRTL: ${isRTL}`);
          
          await createNote(profile, transcription, summary, file.type, language);
          
          setProgress(100);
          setProcessingStage("Complete!");
          
          toast({
            title: "Note created!",
            description: `Your file has been processed in ${calculateSegmentCount(duration)} segments and summarized.`,
          });
        } catch (segmentError: any) {
          console.error('Error in segment processing:', segmentError);
          throw new Error(`Segment processing failed: ${segmentError.message}`);
        }
      } else {
        // Process normally for shorter files
        // Step 1: Converting file
        setProcessingStage("Converting file to MP3...");
        setProgress(10);
        
        toast({
          title: "Processing file",
          description: "Your file is being converted to MP3 format...",
        });

        // Step 2: Transcribing
        setProgress(30);
        setProcessingStage("Transcribing audio...");
        
        // For longer files, show a special message
        if (audioDuration && audioDuration > 1800) { // > 30 minutes
          toast({
            title: "Processing longer audio",
            description: "This may take several minutes. Please keep this window open.",
          });
        }
        
        try {
          const { transcription, summary, language, isRTL } = await handleFileTranscription(file, profile);
          
          // Step 3: Creating note
          setProgress(80);
          setProcessingStage("Creating note...");
          console.log(`Creating note with detected language: ${language || 'unknown'}, isRTL: ${isRTL}`);
          
          await createNote(profile, transcription, summary, file.type, language);
          
          setProgress(100);
          setProcessingStage("Complete!");

          toast({
            title: "Note created!",
            description: `Your file has been converted, transcribed and summarized in ${language || 'the detected language'}.`,
          });
        } catch (processingError: any) {
          console.error('Error in file processing:', processingError);
          throw processingError;
        }
      }

      // Wait a moment to show the completion state before closing
      setTimeout(() => {
        onClose();
      }, 1500);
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
      
      // Show a specific message for timeout errors
      if (errorMessage.includes('timed out') || errorMessage.includes('timeout')) {
        errorMessage = `Processing timed out. For audio files longer than 45 minutes, we'll now split them into segments automatically.`;
      }
      
      // Check for CloudConvert API errors
      if (errorMessage.includes('CloudConvert')) {
        errorMessage = `File processing error: ${errorMessage}. Please try again with a different file or contact support.`;
      }
      
      // Add request ID if available for better debugging
      if (error.requestId) {
        errorMessage += ` (Request ID: ${error.requestId})`;
      }
      
      setErrorDetails(errorMessage);
      setProcessingStage("Error occurred");
      setProgress(0);
      
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: "Check the detailed error message below for more information.",
      });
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
      
      {audioDuration && (
        <div className="mt-2 text-xs flex items-center gap-1 text-gray-500">
          <Clock className="h-3 w-3" />
          <span>Duration: {(audioDuration / 60).toFixed(1)} minutes</span>
          {totalSegments && totalSegments > 1 && (
            <span className="ml-1 text-amber-600">
              (Will be processed in {totalSegments} segments)
            </span>
          )}
        </div>
      )}
      
      {showLongAudioWarning && (
        <Alert className="mt-2 bg-amber-50 border-amber-200">
          <Info className="h-4 w-4 text-amber-500" />
          <AlertTitle className="text-xs text-amber-700">Long audio file detected</AlertTitle>
          <AlertDescription className="text-xs text-amber-600">
            {totalSegments && totalSegments > 1 
              ? `This ${(audioDuration as number / 60).toFixed(1)} minute file will be processed in ${totalSegments} segments. Please keep this window open.`
              : `Processing files longer than 30 minutes may take several minutes. Please keep this window open.`
            }
          </AlertDescription>
        </Alert>
      )}
      
      {isUploading && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{processingStage}</span>
            {progress > 0 && <span>{progress}%</span>}
          </div>
          <Progress value={progress} className="h-2" />
          
          {currentSegment && totalSegments && (
            <div className="mt-1 text-xs text-gray-500">
              Processing segment {currentSegment} of {totalSegments}
            </div>
          )}
        </div>
      )}
      
      {errorDetails && (
        <Alert variant="destructive" className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error processing file</AlertTitle>
          <AlertDescription className="text-xs max-h-32 overflow-y-auto break-words whitespace-pre-wrap">
            {errorDetails}
          </AlertDescription>
        </Alert>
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
