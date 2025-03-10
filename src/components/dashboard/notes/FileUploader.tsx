
import { useState } from 'react';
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
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('File selected:', {
      name: file.name,
      type: file.type,
      size: file.size
    });
    
    setSelectedFile(file);
    setIsUploading(true);
  };

  const handleUploadSuccess = () => {
    setIsUploading(false);
    setStatus('');
    setSelectedFile(null);
    onClose();
  };

  const handleUploadError = (error: Error) => {
    setIsUploading(false);
    setStatus('');
    setSelectedFile(null);
  };

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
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
