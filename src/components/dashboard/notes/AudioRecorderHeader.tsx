
import React from 'react';
import { MessageCircle } from 'lucide-react';

interface AudioRecorderHeaderProps {
  isRecording: boolean;
  isPaused: boolean;
  hasRecording: boolean;
}

const AudioRecorderHeader = ({ isRecording, isPaused, hasRecording }: AudioRecorderHeaderProps) => {
  return (
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
        <MessageCircle size={20} className="text-indigo-600" />
      </div>
      <div className="flex-grow min-w-0">
        <div className="mb-2">
          <h4 className="font-medium text-gray-900">
            {isRecording 
              ? (isPaused ? "Recording Paused" : "Recording in Progress...") 
              : (hasRecording ? "Recording Complete" : "Record Audio")}
          </h4>
          <p className="text-sm text-gray-500 mt-1">
            {isRecording 
              ? (isPaused ? "Click resume to continue recording" : "Click pause to pause recording")
              : (hasRecording ? "Preview or send your recording" : "Start recording your meeting or lecture")}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AudioRecorderHeader;
