
import { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import FileUploadProcessor from './FileUploadProcessor';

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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Clear the input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    console.log('File selected:', {
      name: file.name,
      type: file.type,
      size: file.size
    });
    
    // Create a new File object with normalized type if needed
    let processedFile = file;
    if (file.type === 'audio/mpeg' || file.type === 'audio/x-mpeg' || file.type.includes('mpeg')) {
      console.log('Creating a new File object with normalized MP3 type for MPEG file');
      try {
        // Create a new File object with the same content but normalized type
        processedFile = new File([file], file.name, { type: 'audio/mp3' });
      } catch (err) {
        console.error('Error normalizing file type:', err);
        // Continue with original file if this fails
        processedFile = file;
      }
    }
    
    setSelectedFile(processedFile);
    setIsUploading(true);
    setStatus('Preparing file...');
  };

  const handleUploadSuccess = () => {
    console.log('File upload and processing completed successfully');
    setIsUploading(false);
    setStatus('');
    setSelectedFile(null);
    onClose();
  };

  const handleUploadError = (error: Error) => {
    console.error('File upload error:', error);
    setIsUploading(false);
    setStatus('');
    setSelectedFile(null);
    
    toast({
      variant: "destructive",
      title: "Upload failed",
      description: error.message || "Something went wrong during file processing",
    });
  };

  const handleStatusChange = (newStatus: string) => {
    console.log('Upload status update:', newStatus);
    setStatus(newStatus);
  };

  return (
    <div className="relative">
      <FileUploaderButton
        isDisabled={isProcessing || isRecording || isUploading}
        isUploading={isUploading}
        uploadStatus={status}
        onClick={() => fileInputRef.current?.click()}
      />
      <input
        type="file"
        id="file-upload"
        ref={fileInputRef}
        accept="audio/*,video/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={isProcessing || isRecording || isUploading}
      />
      
      {selectedFile && isUploading && (
        <FileUploadProcessor
          file={selectedFile}
          profile={profile}
          onSuccess={handleUploadSuccess}
          onError={handleUploadError}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
};

export default FileUploader;
