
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
  const [status, setStatus] = useState<string>('');
  
  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Maximum file size is 25MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`,
      });
      return false;
    }

    // We'll allow most audio and video formats as CloudConvert can handle them
    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
      toast({
        variant: "destructive",
        title: "Unsupported file type",
        description: "Please upload an audio or video file (MP3, MP4, WAV, MOV, MPEG, etc.)",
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
      setStatus('Uploading and preparing file...');
      
      // Check if file is not MP3
      if (!file.type.includes('audio/mp3') && !file.type.includes('audio/mpeg')) {
        setStatus('Converting file format using CloudConvert...');
        toast({
          title: "Converting file",
          description: "Your file is being converted to MP3 format. This may take a moment.",
        });
      }
      
      setStatus('Transcribing audio...');
      const { transcription, summary } = await handleFileTranscription(file, profile);
      
      setStatus('Creating note...');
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
      setStatus('');
    }
  };

  return (
    <div className="relative">
      <FileUploaderButton
        isDisabled={isProcessing || isRecording || isUploading}
        isUploading={isUploading}
        uploadStatus={status}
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
