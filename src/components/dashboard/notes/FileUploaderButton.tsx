
import { Upload, Loader } from 'lucide-react';

interface FileUploaderButtonProps {
  isDisabled: boolean;
  onClick: () => void;
  text?: string;
  isUploading?: boolean;
  processingMessage?: string;
}

const FileUploaderButton = ({ 
  isDisabled, 
  onClick, 
  text = "Upload File", 
  isUploading = false,
  processingMessage = "Processing your file..."
}: FileUploaderButtonProps) => {
  return (
    <button 
      onClick={onClick}
      disabled={isDisabled}
      className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
        {isUploading ? (
          <Loader size={20} className="text-indigo-600 animate-spin" />
        ) : (
          <Upload size={20} className="text-indigo-600" />
        )}
      </div>
      <div className="text-left">
        <h4 className="font-medium text-gray-900">{text}</h4>
        <p className="text-sm text-gray-500">
          {isUploading ? processingMessage : "Upload audio or video file (up to 100MB)"}
        </p>
      </div>
    </button>
  );
};

export default FileUploaderButton;
