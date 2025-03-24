
import { Mic, Play, Square, X, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AudioRecorderControlsProps {
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onClearRecording: () => void;
  recordingTime?: number;
  hasRecording: boolean;
  isProcessing: boolean;
  onProcessRecording: () => void;
}

const AudioRecorderControls = ({
  isRecording,
  onStartRecording,
  onStopRecording,
  onClearRecording,
  recordingTime,
  hasRecording,
  isProcessing,
  onProcessRecording
}: AudioRecorderControlsProps) => {
  return (
    <div className="flex items-center gap-2">
      {/* Start Recording Button */}
      {!isRecording && !hasRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onStartRecording}
          disabled={isProcessing}
          className="text-indigo-600"
        >
          <Mic size={16} />
          <span className="ml-1">Start Recording</span>
        </Button>
      )}

      {/* Stop Recording Button */}
      {isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onStopRecording}
          disabled={isProcessing}
        >
          <Square size={16} />
          <span className="ml-1">Stop</span>
        </Button>
      )}

      {/* Clear Recording Button */}
      {hasRecording && !isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearRecording}
          disabled={isProcessing}
          className="text-red-600"
        >
          <X size={16} />
          <span className="ml-1">Clear</span>
        </Button>
      )}

      {/* Process Button - Show only when there's a recording and we're not currently recording */}
      {hasRecording && !isRecording && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onProcessRecording}
          disabled={isProcessing}
          className="text-indigo-600"
        >
          <Send size={16} />
          <span className="ml-1">Process</span>
        </Button>
      )}

      {/* Recording Indicator */}
      {isRecording && (
        <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse ml-2" />
      )}
      
      {/* Recording Time */}
      {recordingTime !== undefined && isRecording && (
        <div className="text-sm text-gray-500 ml-2">
          {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
        </div>
      )}
    </div>
  );
};

export default AudioRecorderControls;
