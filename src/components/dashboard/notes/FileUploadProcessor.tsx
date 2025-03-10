
import { useEffect, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import { handleFileTranscription, createNote } from '@/services/fileUploadService';
import { validateFileUpload } from '@/utils/fileValidation';

interface FileUploadProcessorProps {
  file: File;
  profile: UserProfile | null;
  onSuccess: () => void;
  onError: (error: Error) => void;
  onStatusChange: (status: string) => void;
}

const FileUploadProcessor = ({
  file,
  profile,
  onSuccess,
  onError,
  onStatusChange
}: FileUploadProcessorProps) => {
  const { toast } = useToast();
  const processingRef = useRef(false);
  // Add a file ID ref to track the current file being processed
  const currentFileRef = useRef<string>('');
  
  useEffect(() => {
    // Create a unique identifier for this file upload
    const fileId = `${file.name}-${file.size}-${file.lastModified}`;
    
    // Guard against duplicate processing of the same file
    if (processingRef.current) {
      console.log('Preventing duplicate file processing - already processing');
      return;
    }
    
    // Check if this is the same file as the one we're already processing
    if (currentFileRef.current === fileId) {
      console.log('Preventing duplicate file processing - same file ID', fileId);
      return;
    }
    
    const processFile = async () => {
      if (!profile) {
        onError(new Error("Profile not loaded"));
        return;
      }
      
      // Set processing flag and current file ID to prevent duplicate executions
      processingRef.current = true;
      currentFileRef.current = fileId;
      
      const validation = validateFileUpload(file, profile);
      if (!validation.isValid) {
        toast({
          variant: "destructive",
          title: "Validation error",
          description: validation.errorMessage,
        });
        onError(new Error(validation.errorMessage));
        processingRef.current = false;
        return;
      }

      try {
        console.log('Starting file upload processing', {
          fileName: file.name,
          fileType: file.type,
          fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
          fileId
        });
        
        onStatusChange('Uploading and preparing file...');
        
        // Check if file needs conversion
        const needsConversion = !file.type.includes('audio/mp3') && !file.type.includes('audio/mpeg');
        if (needsConversion) {
          onStatusChange('Converting file format using CloudConvert...');
          toast({
            variant: "default",
            title: "Converting file",
            description: "Your file is being converted to MP3 format. This may take a moment.",
            duration: 10000, // Show for 10 seconds
          });
        } else {
          console.log('File is already in MP3/MPEG format, skipping conversion notice');
        }
        
        onStatusChange('Transcribing audio...');
        console.log('Starting transcription process');
        
        const { transcription, summary, conversionStatus } = await handleFileTranscription(file, profile);
        console.log('Transcription complete', {
          transcriptionLength: transcription.length,
          summaryLength: summary.length,
          conversionStatus,
          fileId
        });
        
        // Check conversion status
        if (conversionStatus === 'failed' || conversionStatus === 'error') {
          toast({
            variant: "default",
            title: "Conversion issue",
            description: "There was an issue converting your file, but we'll try to process it anyway.",
            duration: 5000,
          });
        }
        
        onStatusChange('Creating note...');
        await createNote(profile, transcription, summary, file.type);
        console.log('Note creation complete for file ID:', fileId);

        toast({
          title: "Note created!",
          description: "Your file has been transcribed and summarized.",
        });
        
        onSuccess();
      } catch (error: any) {
        console.error('Error processing file:', error, 'File ID:', fileId);
        
        let errorMessage = error.message || "An unexpected error occurred";
        
        // Provide more specific error messages based on where the error might have occurred
        if (errorMessage.includes('CloudConvert')) {
          errorMessage = `File conversion failed: ${errorMessage}. Try using an MP3 file instead.`;
        } else if (errorMessage.includes('OpenAI') || errorMessage.includes('Whisper')) {
          errorMessage = `Transcription failed: ${errorMessage}. Check your file and try again.`;
        }
        
        toast({
          variant: "destructive",
          title: "Error processing file",
          description: errorMessage,
          duration: 10000, // Show for longer for errors
        });
        onError(error);
      } finally {
        // Reset processing flag in finally block to ensure it's always reset
        processingRef.current = false;
        // We don't reset the file ID here because we want to prevent the same file from being processed again
      }
    };

    processFile();
    
    // Cleanup function to reset processing flag if component unmounts during processing
    return () => {
      processingRef.current = false;
    };
  }, [file, profile, onSuccess, onError, onStatusChange, toast]);

  // This component doesn't render anything, it just processes the file
  return null;
};

export default FileUploadProcessor;
