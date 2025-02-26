
import { MessageCircle } from 'lucide-react';
import { UserProfile } from '@/types/notes';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import AudioRecorderControls from './AudioRecorderControls';

interface AudioRecorderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  onProcessRecording: () => void;
  onClose: () => void;
}

const AudioRecorder = ({ profile, isProcessing, onProcessRecording, onClose }: AudioRecorderProps) => {
  const {
    isRecording,
    isPaused,
    audioUrl,
    audioRef,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    clearRecording,
    playRecording
  } = useAudioRecorder(profile);

  return (
    <div className="w-full space-y-2">
      <div className="w-full p-4 bg-gray-50 rounded-lg flex items-center justify-between">
        <div className="flex items-center flex-1">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
            <MessageCircle size={20} className="text-indigo-600" />
          </div>
          <div className="text-left flex-1">
            <h4 className="font-medium text-gray-900">
              {isRecording 
                ? (isPaused ? "Recording Paused" : "Recording in Progress...") 
                : (audioUrl ? "Recording Complete" : "Record Audio")}
            </h4>
            <p className="text-sm text-gray-500">
              {isRecording 
                ? (isPaused ? "Click resume to continue recording" : "Click pause to pause recording")
                : (audioUrl ? "Preview or send your recording" : "Start recording your meeting or lecture")}
            </p>
          </div>
        </div>
        
        <AudioRecorderControls
          isRecording={isRecording}
          isPaused={isPaused}
          audioUrl={audioUrl}
          profileId={profile?.id}
          isProcessing={isProcessing}
          onPlay={playRecording}
          onPause={pauseRecording}
          onResume={resumeRecording}
          onStop={stopRecording}
          onStart={startRecording}
          onProcess={onProcessRecording}
          onClear={clearRecording}
        />
      </div>
      
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} className="hidden" />
      )}
    </div>
  );
};

export default AudioRecorder;
