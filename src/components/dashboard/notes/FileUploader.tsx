
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile, SummaryLengthOption } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { MAX_FILE_SIZE, handleFileTranscription, createNote } from '@/services/fileUploadService';
import { Button } from "@/components/ui/button";

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
  summaryLength: SummaryLengthOption;
}

const FileUploader = ({ profile, isProcessing, isRecording, onClose, summaryLength }: FileUploaderProps) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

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

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('File selected:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    if (!validateFile(file)) return;
    setSelectedFile(file);
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      toast({
        variant: "destructive",
        title: "No file selected",
        description: "Please select a file first",
      });
      return;
    }

    setIsUploading(true);

    try {
      console.log('Starting file upload with summary option:', {
        value: summaryLength.value,
        instruction: summaryLength.openaiInstruction
      });

      const { transcription, summary } = await handleFileTranscription(selectedFile, profile!, summaryLength);
      await createNote(profile!, transcription, summary, selectedFile.type, summaryLength.value);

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
        description: error.message,
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <FileUploaderButton
          isDisabled={isProcessing || isRecording || isUploading}
          isUploading={isUploading}
          onClick={() => document.getElementById('file-upload')?.click()}
          selectedFile={selectedFile}
        />
        <input
          type="file"
          id="file-upload"
          accept="audio/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
          disabled={isProcessing || isRecording || isUploading}
        />
      </div>
      
      {selectedFile && (
        <div className="flex justify-end space-x-2">
          <Button
            variant="outline"
            onClick={() => setSelectedFile(null)}
            disabled={isUploading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleFileUpload}
            disabled={isUploading}
          >
            Send
          </Button>
        </div>
      )}
    </div>
  );
};

export default FileUploader;

