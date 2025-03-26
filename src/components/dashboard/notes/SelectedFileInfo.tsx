
import React from 'react';

interface SelectedFileInfoProps {
  file: File | null;
}

const SelectedFileInfo: React.FC<SelectedFileInfoProps> = ({ file }) => {
  if (!file) return null;
  
  return (
    <div className="mt-2 text-sm text-gray-600">
      Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
    </div>
  );
};

export default SelectedFileInfo;
