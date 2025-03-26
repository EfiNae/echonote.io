
import { Upload } from 'lucide-react';
import { MAX_FILE_SIZE } from '@/services/fileUploadService';

interface FileUploaderButtonProps {
  isDisabled: boolean;
  onClick: () => void;
  text?: string;
  isUploading?: boolean;
}

const FileUploaderButton = ({ 
  isDisabled, 
  onClick, 
  text = "Upload File", 
  isUploading = false 
}: FileUploaderButtonProps) => {
  // Convert max file size to MB for display
  const maxFileSizeMB = MAX_FILE_SIZE / (1024 * 1024);
  
  return (
    <button 
      onClick={onClick}
      disabled={isDisabled}
      className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
        <Upload size={20} className="text-indigo-600" />
      </div>
      <div className="text-left">
        <h4 className="font-medium text-gray-900">{text}</h4>
        <p className="text-sm text-gray-500">
          {isUploading ? "Processing your file..." : `Upload audio or video file (under ${maxFileSizeMB}MB)`}
        </p>
      </div>
    </button>
  );
};

export default FileUploaderButton;
