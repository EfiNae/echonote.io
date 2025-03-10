
import React from 'react';

interface AudioIndicatorProps {
  isRecording: boolean;
  isPaused: boolean;
}

const AudioIndicator = ({ isRecording, isPaused }: AudioIndicatorProps) => {
  if (!isRecording || isPaused) return null;
  
  return (
    <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse ml-2" />
  );
};

export default AudioIndicator;
