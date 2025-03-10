
import React from 'react';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { UserProfile } from '@/types/notes';
import AudioRecorderHeader from './AudioRecorderHeader';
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
        <AudioRecorderHeader 
          isRecording={isRecording}
          isPaused={isPaused}
          hasRecording={Boolean(audioUrl)}
        />
        
        <div className="flex items-center gap-2 mt-3">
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
      
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} className="hidden" />
      )}
    </div>
  );
};

export default AudioRecorder;
