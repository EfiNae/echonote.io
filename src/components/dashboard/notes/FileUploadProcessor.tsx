
import { useEffect } from 'react';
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
  
  const processFile = async () => {
    if (!profile) {
      onError(new Error("Profile not loaded"));
      return;
    }
    
    const validation = validateFileUpload(file, profile);
    if (!validation.isValid) {
      toast({
        variant: "destructive",
        title: "Validation error",
        description: validation.errorMessage,
      });
      onError(new Error(validation.errorMessage));
      return;
    }

    try {
      onStatusChange('Uploading and preparing file...');
      
      // Check if file is not MP3
      if (!file.type.includes('audio/mp3') && !file.type.includes('audio/mpeg')) {
        onStatusChange('Converting file format using CloudConvert...');
        toast({
          title: "Converting file",
          description: "Your file is being converted to MP3 format. This may take a moment.",
          duration: 10000, // Show for 10 seconds
        });
      }
      
      onStatusChange('Transcribing audio...');
      const { transcription, summary, conversionStatus } = await handleFileTranscription(file, profile);
      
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

      toast({
        title: "Note created!",
        description: "Your file has been transcribed and summarized.",
      });
      
      onSuccess();
    } catch (error: any) {
      console.error('Error processing file:', error);
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message || "An unexpected error occurred",
        duration: 10000, // Show for longer for errors
      });
      onError(error);
    }
  };

  // Fix: Use useEffect instead of useState to process the file when component mounts
  useEffect(() => {
    processFile();
    // We only want this to run once when the component mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // This component doesn't render anything, it just processes the file
  return null;
};

export default FileUploadProcessor;
