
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

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Maximum file size is 25MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`,
      });
      return false;
    }

    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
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

    console.log('File upload started:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    if (!validateFile(file)) return;

    setIsUploading(true);

    try {
      const { transcription, summary } = await handleFileTranscription(file, profile);
      await createNote(profile, transcription, summary, file.type);

      toast({
        title: "Note created!",
        description: "Your file has been transcribed and summarized.",
      });

      onClose();
    } catch (error: any) {
      console.error('Error processing file:', error);
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message || "An unexpected error occurred",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="relative">
      <FileUploaderButton
        isDisabled={isProcessing || isRecording || isUploading}
        isUploading={isUploading}
        onClick={() => document.getElementById('file-upload')?.click()}
      />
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

