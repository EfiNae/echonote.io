
import { Play, Pause, X, Send, MessageCircle } from 'lucide-react';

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
  onProcess
}: AudioRecorderControlsProps) => {
  return (
    <div className="flex items-center gap-2">
      {(audioUrl || (!isRecording && profileId)) && (
        <button
          onClick={onPlay}
          className="p-2 hover:bg-gray-200 rounded-full"
          disabled={isProcessing}
        >
          <Play size={16} className="text-gray-600" />
        </button>
      )}
      
      {isRecording ? (
        <>
          <button
            onClick={isPaused ? onResume : onPause}
            className="p-2 hover:bg-gray-200 rounded-full"
            disabled={isProcessing}
          >
            {isPaused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button
            onClick={onStop}
            className="p-2 hover:bg-gray-200 rounded-full"
            disabled={isProcessing}
          >
            <X size={16} />
          </button>
        </>
      ) : (
        <button
          onClick={onStart}
          className="p-2 hover:bg-gray-200 rounded-full"
          disabled={isProcessing}
        >
          <MessageCircle size={16} />
        </button>
      )}
      
      {(audioUrl || (!isRecording && profileId)) && (
        <button
          onClick={onProcess}
          className="p-2 hover:bg-gray-200 rounded-full text-indigo-600"
          disabled={isProcessing}
        >
          <Send size={16} />
        </button>
      )}
      
      {isRecording && !isPaused && (
        <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
      )}
    </div>
  );
};

export default AudioRecorderControls;
