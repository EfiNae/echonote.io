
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
  
  return (
    <div className="mt-4 w-full">
      <div className="flex justify-between mb-1">
        <p className={`text-sm font-medium ${error ? 'text-red-600' : 'text-gray-700'}`}>
          {error ? (
            <span className="flex items-center">
              <AlertCircle size={16} className="mr-1" />
              {error}
            </span>
          ) : (
            title
          )}
        </p>
        {!error && <p className="text-sm font-medium text-gray-700">{Math.round(progress)}%</p>}
      </div>
      {!error && <Progress value={progress} className="h-2" />}
      {error && (
        <div className="bg-red-100 border border-red-300 rounded-md p-2 mt-1">
          <p className="text-xs text-red-700">{error}</p>
          {error.includes("timeout") && (
            <p className="text-xs text-red-700 mt-1">
              The audio file may be too large. Try using a shorter recording or compress the file before uploading.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default ProcessingStatus;
