
import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  message?: string;
  subMessage?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  message = "Loading...",
  subMessage
}) => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
        <p className="mt-4 text-gray-700 font-medium">{message}</p>
        {subMessage && (
          <p className="mt-2 text-sm text-gray-500">{subMessage}</p>
        )}
      </div>
    </div>
  );
};

export default LoadingSpinner;
