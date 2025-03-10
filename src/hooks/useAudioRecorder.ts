
import { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import { AudioRecorderService } from '@/services/audioRecorderService';
import { saveChunkToSupabase, getRecordingFromSupabase } from '@/utils/audioStorage';

export const useAudioRecorder = (profile: UserProfile | null) => {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const recorderServiceRef = useRef<AudioRecorderService | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const createAudioUrl = (chunks: Blob[], mimeType: string): string => {
    if (chunks.length > 0) {
      const audioBlob = new Blob(chunks, { type: mimeType });
      console.log('Created audio blob of size:', audioBlob.size);
      const url = URL.createObjectURL(audioBlob);
      console.log('Created audio URL:', url);
      return url;
    }
    console.warn('No audio chunks available');
    return '';
  };

  const startRecording = async () => {
    try {
      // Clear any existing audio URL when starting a new recording
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
      
      // Create new recorder service
      recorderServiceRef.current = new AudioRecorderService(
        // Handle chunk available
        async (chunk) => {
          await saveChunkToSupabase(chunk, profile?.id);
        },
        // Handle recording complete
        (chunks, mimeType) => {
          const url = createAudioUrl(chunks, mimeType);
          setAudioUrl(url);
        }
      );
      
      await recorderServiceRef.current.startRecording();
      setIsRecording(true);
      setIsPaused(false);
      
      toast({
        title: "Recording started",
        description: "Speak clearly into your microphone",
      });
    } catch (error: any) {
      console.error('Recording error:', error);
      toast({
        variant: "destructive",
        title: "Error starting recording",
        description: error.message,
      });
    }
  };

  const pauseRecording = () => {
    if (recorderServiceRef.current && isRecording) {
      recorderServiceRef.current.pauseRecording();
      setIsPaused(true);
      
      toast({
        title: "Recording paused",
        description: "Click to resume recording",
      });
    }
  };

  const resumeRecording = () => {
    if (recorderServiceRef.current && isRecording) {
      recorderServiceRef.current.resumeRecording();
      setIsPaused(false);
      
      toast({
        title: "Recording resumed",
        description: "Continue speaking into your microphone",
      });
    }
  };

  const stopRecording = () => {
    if (recorderServiceRef.current && isRecording) {
      console.log('Stopping recording...');
      recorderServiceRef.current.stopRecording();
      setIsRecording(false);
      setIsPaused(false);

      toast({
        title: "Recording stopped",
        description: "You can now preview or send your recording",
      });
    }
  };

  const clearRecording = () => {
    console.log('Clearing recording...');
    if (recorderServiceRef.current && isRecording) {
      stopRecording();
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    
    toast({
      title: "Recording cleared",
      description: "You can start a new recording",
    });
  };

  const playRecording = async () => {
    if (!audioUrl && !isRecording) {
      try {
        const remoteAudioUrl = await getRecordingFromSupabase(profile?.id);
        
        if (remoteAudioUrl) {
          console.log('Playing audio from remote URL:', remoteAudioUrl);
          const audio = new Audio(remoteAudioUrl);
          audioRef.current = audio;
          audio.play();
        }
      } catch (error: any) {
        console.error('Playback error:', error);
        toast({
          variant: "destructive",
          title: "Error playing recording",
          description: error.message,
        });
      }
    } else if (audioUrl) {
      console.log('Playing audio from URL:', audioUrl);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.play();
    }
  };

  return {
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
  };
};
