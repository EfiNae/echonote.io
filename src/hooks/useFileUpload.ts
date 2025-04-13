import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import { 
  checkCloudConvertKey,
  processAudioFile
} from '@/services/fileConversionService';
import { handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';

// Maximum file size in MB
const MAX_FILE_SIZE_MB = 80; // Increased from 75MB to 80MB

export const useFileUpload = (
  profile: UserProfile | null,
  onClose: () => void
) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [isCheckingApiKey, setIsCheckingApiKey] = useState(false);
  const [apiKeyValid, setApiKeyValid] = useState<boolean | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>("Processing your file...");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [keyInfo, setKeyInfo] = useState<any>(null);
  const [errorStatusCode, setErrorStatusCode] = useState<number | null>(null);
  const [jobErrorDetails, setJobErrorDetails] = useState<Array<{operation: string, errors: string}> | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [processingTimes, setProcessingTimes] = useState<{[key: string]: number}>({});

  const checkApiKey = async () => {
    setIsCheckingApiKey(true);
    try {
      const result = await checkCloudConvertKey();
      setApiKeyValid(result.success);
      
      if (!result.success) {
        setErrorDetails(result.error || "CloudConvert API key validation failed");
        setKeyInfo(result.keyInfo || null);
        setErrorStatusCode(result.statusCode || null);
        console.error("CloudConvert API key validation failed:", result);
      } else {
        console.log("CloudConvert API key validated successfully:", result.accountInfo);
      }
    } catch (error) {
      console.error("Error checking CloudConvert API key:", error);
      setApiKeyValid(false);
    } finally {
      setIsCheckingApiKey(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Check file size against MAX_FILE_SIZE_MB (80MB)
      if (files[0].size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File too large",
          description: `Maximum file size is ${MAX_FILE_SIZE_MB}MB. Please compress your audio or use a smaller file.`,
        });
        return;
      }
      
      setSelectedFile(files[0]);
      console.log(`File selected: ${files[0].name} (${(files[0].size / 1024 / 1024).toFixed(2)}MB, ${files[0].type})`);
    }
  };

  const resetState = () => {
    setIsUploading(false);
    setSelectedFile(null);
    setConversionProgress(0);
    setErrorDetails(null);
    setJobErrorDetails(null);
    setRetryCount(0);
    setProcessingTimes({});
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        variant: "destructive",
        title: "No file selected",
        description: "Please select a file first",
      });
      return;
    }

    if (!profile) {
      toast({
        variant: "destructive",
        title: "Profile not loaded",
        description: "Please wait for your profile to load or try refreshing",
      });
      return;
    }

    if (apiKeyValid === false) {
      toast({
        variant: "destructive",
        title: "CloudConvert API key invalid",
        description: "Please check your CloudConvert API key in Supabase Edge Function Secrets",
      });
      return;
    }

    // Double-check file size before upload
    if (selectedFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Maximum file size is ${MAX_FILE_SIZE_MB}MB. Please compress your audio or use a smaller file.`,
      });
      return;
    }

    setIsUploading(true);
    setConversionProgress(0);
    setErrorDetails(null);
    setJobErrorDetails(null);
    
    try {
      toast({
        title: "Processing file",
        description: "Your file is being processed. This may take a moment...",
      });

      console.log("Starting file processing for:", {
        fileName: selectedFile.name,
        fileSize: `${(selectedFile.size / 1024 / 1024).toFixed(2)}MB`,
        fileType: selectedFile.type,
        timestamp: new Date().toISOString()
      });
      
      // Step 1: Initial setup
      const startTime = performance.now();
      setProcessingTimes(prev => ({...prev, start: startTime}));
      
      setProcessingStatus("Preparing file for conversion...");
      setConversionProgress(5);
      
      // Using simulated progress updates with throttling for larger files
      const progressStep = selectedFile.size > 20 * 1024 * 1024 ? 0.5 : 1;
      const progressUpdater = setInterval(() => {
        setConversionProgress(prev => {
          const newProgress = prev + progressStep;
          if (newProgress >= 90) {
            clearInterval(progressUpdater);
            return 90;
          }
          return newProgress;
        });
      }, 2000);
      
      // Step 2: Process the file (convert, upload, wait for completion, download)
      setProcessingStatus("Processing your audio file...");
      const processResult = await processAudioFile(selectedFile);
      
      setProcessingTimes(prev => ({...prev, conversion: performance.now() - startTime}));
      
      // Clear the interval regardless of result
      clearInterval(progressUpdater);
      
      if (!processResult.success || !processResult.convertedFile) {
        setJobErrorDetails(processResult.jobErrorDetails || null);
        throw new Error(processResult.error || "Unknown error during file processing");
      }
      
      // Step 3: Process the downloaded file with Whisper and OpenAI
      setProcessingStatus("Transcribing audio...");
      setConversionProgress(95);
      
      try {
        const transcriptionStartTime = performance.now();
        
        const { transcription, summary, title, language, isRTL } = await handleFileTranscription(
          processResult.convertedFile, 
          profile
        );
        
        setProcessingTimes(prev => ({
          ...prev, 
          transcription: performance.now() - transcriptionStartTime,
          total: performance.now() - startTime
        }));
        
        console.log("Transcription completed:", {
          transcriptionLength: transcription.length,
          summaryLength: summary.length,
          title: title,
          language: language,
          isRTL: isRTL,
          processingTimeMs: performance.now() - startTime
        });
        
        // Step 4: Create note in the database with the auto-generated title
        await createNote(profile, transcription, summary, 'audio/mpeg', language, isRTL, title);
        
        setConversionProgress(100);
        
        toast({
          title: "File processed successfully!",
          description: "Your file has been converted, transcribed and saved.",
        });
        
        // Close the dialog
        onClose();
        // Reload the notes list
        location.reload();
      } catch (transcriptionError: any) {
        console.error('Error in transcription or note creation step:', transcriptionError);
        
        // Enhanced error logging
        console.error('Transcription error details:', {
          message: transcriptionError.message,
          stack: transcriptionError.stack,
          name: transcriptionError.name,
          fileName: selectedFile.name,
          fileSize: `${(selectedFile.size / 1024 / 1024).toFixed(2)}MB`,
          fileType: selectedFile.type,
          processingTime: `${(performance.now() - startTime) / 1000}s`
        });
        
        // If this is our first error, try once more with exponential backoff
        if (retryCount < 2) {
          const newRetryCount = retryCount + 1;
          setRetryCount(newRetryCount);
          
          toast({
            title: `Retrying (${newRetryCount}/2)`,
            description: "Processing encountered an issue. Retrying...",
          });
          
          // Wait before retrying (exponential backoff)
          const backoffMs = Math.pow(2, newRetryCount) * 1000;
          console.log(`Retrying in ${backoffMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
          
          handleUpload();
          return;
        }
        
        // Otherwise, handle specific error cases more gracefully
        if (transcriptionError.message?.includes('too large') || 
            transcriptionError.message?.includes('exceeds') ||
            transcriptionError.message?.includes('exceeded')) {
          throw new Error(`The file is too large for our transcription service. Maximum allowed size is ${MAX_FILE_SIZE_MB}MB.`);
        } else if (transcriptionError.message?.includes('timeout')) {
          throw new Error('The transcription process timed out. This might be due to server load. Please try again with a smaller file or try later.');
        } else if (transcriptionError.message?.includes('Failed to fetch') || transcriptionError.message?.includes('network')) {
          throw new Error('Network connection error during transcription. Please check your internet connection and try again.');
        } else {
          throw transcriptionError;
        }
      }
    } catch (error: any) {
      console.error('Error processing file:', error);
      
      // Enhanced error logging
      console.error('File processing error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name,
        fileName: selectedFile?.name,
        fileSize: selectedFile ? `${(selectedFile.size / 1024 * 1024).toFixed(2)}MB` : 'unknown',
        fileType: selectedFile?.type,
        retryCount: retryCount,
        processingTimes: processingTimes
      });
      
      setErrorDetails(error.message || "An unknown error occurred");
      
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message || "An unknown error occurred",
      });
    } finally {
      if (retryCount === 0) {
        resetState();
      }
    }
  };

  return {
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
  };
};
