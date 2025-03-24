
import { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";

export function useMediaRecorder() {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const getSupportedMimeType = (): string => {
    const mimeTypes = [
      'audio/webm',
      'audio/mp4',
      'audio/ogg',
      'audio/wav'
    ];

    for (const mimeType of mimeTypes) {
      if (MediaRecorder.isTypeSupported(mimeType)) {
        return mimeType;
      }
    }
    
    throw new Error('No supported audio MIME type found');
  };

  const setupMediaRecorder = async () => {
    try {
      // Clear any existing audio data
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
      chunksRef.current = [];
      setAudioBlob(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const selectedMimeType = getSupportedMimeType();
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
        } else {
          console.warn('No audio chunks available after recording');
        }
      };

      return mediaRecorder;
    } catch (error: any) {
      console.error('Error setting up media recorder:', error);
      toast({
        variant: "destructive",
        title: "Error setting up recording",
        description: error.message,
      });
      throw error;
    }
  };

  const clearRecording = () => {
    console.log('Clearing recording...');
    if (mediaRecorderRef.current?.state !== 'inactive') {
      stopRecorder();
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setAudioBlob(null);
    chunksRef.current = [];
  };

  const startRecorder = async () => {
    try {
      const mediaRecorder = await setupMediaRecorder();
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

  const pauseRecorder = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      
      toast({
        title: "Recording paused",
        description: "Click to resume recording",
      });
    }
  };

  const resumeRecorder = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      
      toast({
        title: "Recording resumed",
        description: "Continue speaking into your microphone",
      });
    }
  };

  const stopRecorder = () => {
    if (mediaRecorderRef.current && isRecording) {
      console.log('Stopping recording...');
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      setIsPaused(false);

      toast({
        title: "Recording stopped",
        description: "You can now preview or send your recording",
      });
    }
  };

  return {
    isRecording,
    isPaused,
    audioUrl,
    audioBlob,
    startRecorder,
    pauseRecorder,
    resumeRecorder,
    stopRecorder,
    clearRecording
  };
}
