
import { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const useAudioRecorder = (profile: UserProfile | null) => {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const saveChunkToSupabase = async (chunk: Blob) => {
    try {
      const chunkBuffer = await chunk.arrayBuffer();
      const base64Chunk = btoa(
        String.fromCharCode(...new Uint8Array(chunkBuffer))
      );

      await supabase.functions.invoke('save-audio-chunk', {
        body: {
          chunk: base64Chunk,
          timestamp: Date.now(),
          userId: profile?.id
        }
      });
    } catch (error) {
      console.error('Error saving chunk:', error);
    }
  };

  const startRecording = async () => {
    try {
      // Clear any existing audio URL and chunks when starting a new recording
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
      chunksRef.current = [];
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mimeTypes = [
        'audio/mpeg',
        'audio/mp4',
        'audio/aac',
        'audio/webm'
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

      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
          await saveChunkToSupabase(event.data);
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
        } else {
          console.warn('No audio chunks available after recording');
        }
      };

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
    chunksRef.current = [];
    
    toast({
      title: "Recording cleared",
      description: "You can start a new recording",
    });
  };

  const playRecording = async () => {
    if (!audioUrl && !isRecording) {
      try {
        const { data, error } = await supabase.functions.invoke('get-recording', {
          body: { userId: profile?.id }
        });

        if (error) throw error;

        if (data.audioUrl) {
          console.log('Playing audio from URL:', data.audioUrl);
          const audio = new Audio(data.audioUrl);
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
