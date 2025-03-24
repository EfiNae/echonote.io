
import { useState, useRef, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import { processAudioInChunks } from '@/utils/audioProcessing';
import { UserProfile } from '@/types/notes';

export const useAudioRecorder = (profile?: UserProfile | null) => {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const startRecording = async () => {
    try {
      // Clear any existing audio URL and chunks when starting a new recording
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
      chunksRef.current = [];
      setAudioBlob(null);
      setRecordingTime(0);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mimeTypes = [
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
        'audio/wav'
      ];

      let selectedMimeType = '';
      for (const mimeType of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mimeType)) {
          selectedMimeType = mimeType;
          break;
        }
      }

      if (!selectedMimeType) {
        throw new Error('No supported audio MIME type found');
      }

      console.log('Using MIME type:', selectedMimeType);
      
      const mediaRecorder = new MediaRecorder(stream, { 
        mimeType: selectedMimeType,
        audioBitsPerSecond: 128000
      });
      
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        console.log('MediaRecorder stopped, creating blob from chunks:', chunksRef.current.length);
        if (chunksRef.current.length > 0) {
          const audioBlob = new Blob(chunksRef.current, { type: selectedMimeType });
          console.log('Created audio blob of size:', audioBlob.size);
          const url = URL.createObjectURL(audioBlob);
          console.log('Created audio URL:', url);
          setAudioUrl(url);
          setAudioBlob(audioBlob);
          // Stop the timer
          if (timerRef.current) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
        } else {
          console.warn('No audio chunks available after recording');
        }
      };

      // Start the timer
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prevTime => prevTime + 1);
      }, 1000);

      mediaRecorder.start(1000);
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
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      
      // Pause the timer
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      
      toast({
        title: "Recording paused",
        description: "Click to resume recording",
      });
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      
      // Resume the timer
      if (!timerRef.current) {
        timerRef.current = window.setInterval(() => {
          setRecordingTime(prevTime => prevTime + 1);
        }, 1000);
      }
      
      toast({
        title: "Recording resumed",
        description: "Continue speaking into your microphone",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      console.log('Stopping recording...');
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      setIsPaused(false);

      // Stop the timer
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }

      toast({
        title: "Recording stopped",
        description: "You can now preview or send your recording",
      });
    }
  };

  const clearRecording = () => {
    console.log('Clearing recording...');
    if (mediaRecorderRef.current?.state !== 'inactive') {
      stopRecording();
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setAudioBlob(null);
    setRecordingTime(0);
    chunksRef.current = [];
    
    toast({
      title: "Recording cleared",
      description: "You can start a new recording",
    });
  };

  const playRecording = async () => {
    if (audioUrl) {
      console.log('Playing audio from URL:', audioUrl);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      await audio.play();
    }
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
