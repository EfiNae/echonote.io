
import { Upload } from 'lucide-react';

interface FileUploaderButtonProps {
  isDisabled: boolean;
  isUploading: boolean;
  onClick: () => void;
  selectedFile: File | null;
}

const FileUploaderButton = ({ isDisabled, isUploading, onClick, selectedFile }: FileUploaderButtonProps) => {
  return (
    <button 
      onClick={onClick}
      disabled={isDisabled}
      className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
        <Upload size={20} className="text-indigo-600" />
      </div>
      <div className="text-left flex-1">
        <h4 className="font-medium text-gray-900">
          {selectedFile ? selectedFile.name : "Upload File"}
        </h4>
        <p className="text-sm text-gray-500">
          {isUploading ? "Processing your file..." : 
           selectedFile ? `${Math.round(selectedFile.size / 1024 / 1024)}MB - Click to change file` :
           "Upload audio or video file (max 25MB)"}
        </p>
      </div>
    </button>
  );
};

export default FileUploaderButton;
