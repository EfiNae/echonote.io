
import { Upload, Loader } from 'lucide-react';

interface FileUploaderButtonProps {
  isDisabled: boolean;
  onClick: () => void;
  text?: string;
  isUploading?: boolean;
  processingMessage?: string;
  progress?: number;
}

const FileUploaderButton = ({ 
  isDisabled, 
  onClick, 
  text = "Upload File", 
  isUploading = false,
  processingMessage = "Processing your file...",
  progress
}: FileUploaderButtonProps) => {
  return (
    <button 
      onClick={onClick}
      disabled={isDisabled}
      className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-800 flex items-center justify-center mr-4">
        {isUploading ? (
          <Loader size={20} className="text-indigo-600 dark:text-indigo-400 animate-spin" />
        ) : (
          <Upload size={20} className="text-indigo-600 dark:text-indigo-400" />
        )}
      </div>
      <div className="text-left flex-1">
        <h4 className="font-medium text-gray-900 dark:text-white">{text}</h4>
        <p className="text-sm text-gray-500 dark:text-gray-300">
          {isUploading ? processingMessage : "Upload audio or video file (up to 100MB)"}
        </p>
        
        {isUploading && typeof progress === 'number' && (
          <div className="mt-2">
            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5">
              <div 
                className="bg-indigo-600 dark:bg-indigo-500 h-1.5 rounded-full transition-all duration-300" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between mt-0.5">
              <p className="text-xs text-gray-500 dark:text-gray-300">Converting...</p>
              <p className="text-xs text-right mt-0.5 text-gray-500 dark:text-gray-300">{progress}%</p>
            </div>
          </div>
        )}
      </div>
    </button>
  );
};

export default FileUploaderButton;
