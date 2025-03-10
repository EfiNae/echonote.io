
import { Upload } from 'lucide-react';

interface FileUploaderButtonProps {
  isDisabled: boolean;
  isUploading: boolean;
  uploadStatus?: string;
  onClick: () => void;
}

const FileUploaderButton = ({ 
  isDisabled, 
  isUploading, 
  uploadStatus, 
  onClick 
}: FileUploaderButtonProps) => {
  const getDescription = () => {
    if (isUploading) {
      return uploadStatus || "Processing your file...";
    }
    return "Upload audio or video file (MP3, MP4, WAV, MOV, etc.)";
  };

  return (
    <button 
      onClick={onClick}
      disabled={isDisabled}
      className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
        <Upload 
          size={20} 
          className={`${isUploading ? 'animate-pulse text-indigo-800' : 'text-indigo-600'}`} 
        />
      </div>
      <div className="text-left flex-1">
        <h4 className="font-medium text-gray-900">Upload File</h4>
        <p className="text-sm text-gray-500">{getDescription()}</p>
      </div>
      {isUploading && (
        <div className="ml-2 h-4 w-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin"></div>
      )}
    </button>
  );
};

export default FileUploaderButton;
