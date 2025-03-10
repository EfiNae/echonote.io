
import React from 'react';
import { Mic, Play, Pause, X, Send, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AudioIndicator from './AudioIndicator';

interface AudioRecorderControlsProps {
  isRecording: boolean;
  isPaused: boolean;
  audioUrl: string | null;
  profileId?: string;
  isProcessing: boolean;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onStart: () => void;
  onProcess: () => void;
  onClear: () => void;
}

const AudioRecorderControls = ({
  isRecording,
  isPaused,
  audioUrl,
  profileId,
  isProcessing,
  onPlay,
  onPause,
  onResume,
  onStop,
  onStart,
  onProcess,
  onClear
}: AudioRecorderControlsProps) => {
  return (
    <div className="flex items-center gap-2">
      {/* Start Recording Button */}
      {!isRecording && !audioUrl && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onStart}
          disabled={isProcessing}
          className="text-indigo-600"
        >
          <Mic size={16} />
          <span className="ml-1">Start Recording</span>
        </Button>
      )}

      {/* Pause/Resume Button */}
      {isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={isPaused ? onResume : onPause}
          disabled={isProcessing}
        >
          {isPaused ? <Play size={16} /> : <Pause size={16} />}
          <span className="ml-1">{isPaused ? "Resume" : "Pause"}</span>
        </Button>
      )}

      {/* Stop Recording Button */}
      {isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onStop}
          disabled={isProcessing}
        >
          <Square size={16} />
          <span className="ml-1">Stop</span>
        </Button>
      )}

      {/* Play Button - Only show when there's a recording and we're not showing the Send button */}
      {audioUrl && !isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onPlay}
          disabled={isProcessing}
        >
          <Play size={16} />
          <span className="ml-1">Play</span>
        </Button>
      )}

      {/* Clear Recording Button */}
      {audioUrl && !isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={isProcessing}
          className="text-red-600"
        >
          <X size={16} />
          <span className="ml-1">Clear</span>
        </Button>
      )}

      {/* Send Button - Show only when there's a recording and we're not currently recording */}
      {audioUrl && !isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onProcess}
          disabled={isProcessing}
          className="text-indigo-600"
        >
          <Send size={16} />
          <span className="ml-1">Process</span>
        </Button>
      )}

      {/* Recording Indicator */}
      <AudioIndicator isRecording={isRecording} isPaused={isPaused} />
    </div>
  );
};

export default AudioRecorderControls;
