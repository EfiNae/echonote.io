
import { MessageCircle } from 'lucide-react';
import { UserProfile } from '@/types/notes';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import AudioRecorderControls from './AudioRecorderControls';

interface AudioRecorderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  onProcessRecording: (audioUrl: string | null) => void;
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
    <div className="w-full relative">
      <div className="bg-gray-50 rounded-lg p-4 mb-4">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
            <MessageCircle size={20} className="text-indigo-600" />
          </div>
          <div className="flex-grow min-w-0">
            <div className="mb-2">
              <h4 className="font-medium text-gray-900">
                {isRecording 
                  ? (isPaused ? "Recording Paused" : "Recording in Progress...") 
                  : (audioUrl ? "Recording Complete" : "Record Audio")}
              </h4>
              <p className="text-sm text-gray-500 mt-1">
                {isRecording 
                  ? (isPaused ? "Click resume to continue recording" : "Click pause to pause recording")
                  : (audioUrl ? "Preview or send your recording" : "Start recording your meeting or lecture")}
              </p>
            </div>
            <div className="flex items-center gap-2">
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
                onProcess={() => onProcessRecording(audioUrl)}
                onClear={clearRecording}
              />
            </div>
          </div>
        </div>
      </div>
      
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} className="hidden" />
      )}
    </div>
  );
};

export default AudioRecorder;

