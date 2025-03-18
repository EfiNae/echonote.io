
import React from 'react';
import { Progress } from '@/components/ui/progress';

interface ProcessingStatusProps {
  title: string;
  progress: number;
  isVisible: boolean;
}

const ProcessingStatus: React.FC<ProcessingStatusProps> = ({ 
  title, 
  progress, 
  isVisible 
}) => {
  if (!isVisible) return null;
  
  return (
    <div className="mt-4 w-full">
      <div className="flex justify-between mb-1">
        <p className="text-sm font-medium text-gray-700">{title}</p>
        <p className="text-sm font-medium text-gray-700">{Math.round(progress)}%</p>
      </div>
      <Progress value={progress} className="h-2" />
    </div>
  );
};

export default ProcessingStatus;
