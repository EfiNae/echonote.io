
import React from 'react';
import { Progress } from '@/components/ui/progress';
import { AlertCircle } from 'lucide-react';

interface ProcessingStatusProps {
  title: string;
  progress: number;
  isVisible: boolean;
  error?: string | null;
}

const ProcessingStatus: React.FC<ProcessingStatusProps> = ({ 
  title, 
  progress, 
  isVisible,
  error = null
}) => {
  if (!isVisible) return null;
  
  // Function to provide more helpful error messages
  const getEnhancedErrorMessage = (error: string) => {
    if (error.includes('Edge Function') || error.includes('send a request')) {
      return (
        <>
          <p className="text-sm font-medium text-red-600 mb-2">
            Failed to communicate with the processing service
          </p>
          <ul className="text-xs text-red-700 list-disc pl-4 space-y-1">
            <li>Check your internet connection</li>
            <li>The file may be too large or in an unsupported format</li>
            <li>If the problem persists, try a shorter recording or a different file</li>
          </ul>
        </>
      );
    }
    if (error.includes('timeout')) {
      return (
        <>
          <p className="text-sm font-medium text-red-600 mb-2">
            Processing timed out
          </p>
          <ul className="text-xs text-red-700 list-disc pl-4 space-y-1">
            <li>The audio file is likely too large for processing</li>
            <li>Try recording or uploading a shorter audio clip (under 10 minutes)</li>
            <li>You can also try compressing the file before uploading</li>
          </ul>
        </>
      );
    }
    
    // Default error message
    return <p className="text-xs text-red-700">{error}</p>;
  };
  
  return (
    <div className="mt-4 w-full">
      <div className="flex justify-between mb-1">
        <p className={`text-sm font-medium ${error ? 'text-red-600' : 'text-gray-700'}`}>
          {error ? (
            <span className="flex items-center">
              <AlertCircle size={16} className="mr-1" />
              Error
            </span>
          ) : (
            title
          )}
        </p>
        {!error && <p className="text-sm font-medium text-gray-700">{Math.round(progress)}%</p>}
      </div>
      {!error && <Progress value={progress} className="h-2" />}
      {error && (
        <div className="bg-red-100 border border-red-300 rounded-md p-3 mt-1">
          {getEnhancedErrorMessage(error)}
        </div>
      )}
    </div>
  );
};

export default ProcessingStatus;
