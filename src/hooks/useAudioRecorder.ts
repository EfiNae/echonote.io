
import { useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import { useAudioTimer } from './audio/useAudioTimer';
import { useMediaRecorder } from './audio/useMediaRecorder';
import { useAudioPlayer } from './audio/useAudioPlayer';

export const useAudioRecorder = (profile?: UserProfile | null) => {
  const { toast } = useToast();
  const { 
    isRecording, 
    isPaused, 
    audioUrl, 
    audioBlob, 
    startRecorder,
    pauseRecorder,
    resumeRecorder,
    stopRecorder,
    clearRecording 
  } = useMediaRecorder();
  
  const {
    recordingTime,
    startTimer,
    pauseTimer,
    resetTimer
  } = useAudioTimer();
  
  const { audioRef, playAudio } = useAudioPlayer();

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const startRecording = async () => {
    resetTimer();
    await startRecorder();
    startTimer();
  };

  const pauseRecording = () => {
    pauseRecorder();
    pauseTimer();
  };

  const resumeRecording = () => {
    resumeRecorder();
    startTimer();
  };

  const stopRecording = () => {
    stopRecorder();
    pauseTimer();
  };

  const playRecording = async () => {
    await playAudio(audioUrl);
  };

  return {
    isRecording,
    isPaused,
    audioUrl,
    audioBlob,
    recordingTime,
    audioRef,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    clearRecording,
    playRecording
  };
};
