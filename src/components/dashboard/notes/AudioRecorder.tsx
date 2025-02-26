
import { useState, useRef } from 'react';
import { MessageCircle, Play, Pause, Send, X } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

interface AudioRecorderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  onProcessRecording: () => void;
  onClose: () => void;
}

const AudioRecorder = ({ profile, isProcessing, onProcessRecording, onClose }: AudioRecorderProps) => {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Try different MIME types in order of preference
      const mimeTypes = [
        'audio/mpeg', // MP3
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
        audioBitsPerSecond: 128000 // Set to 128kbps for MP3
      });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
          await saveChunkToSupabase(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: selectedMimeType });
        setAudioUrl(URL.createObjectURL(audioBlob));
      };

      mediaRecorder.start(1000); // Chunk every second for better handling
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

  const playRecording = async () => {
    if (!audioUrl && !isRecording) {
      try {
        const { data, error } = await supabase.functions.invoke('get-recording', {
          body: { userId: profile?.id }
        });

        if (error) throw error;

        if (data.audioUrl) {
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
      audioRef.current?.play();
    }
  };

  return (
    <div className="w-full space-y-2">
      <div className="w-full p-4 bg-gray-50 rounded-lg flex items-center justify-between">
        <div className="flex items-center flex-1">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
            <MessageCircle size={20} className="text-indigo-600" />
          </div>
          <div className="text-left flex-1">
            <h4 className="font-medium text-gray-900">
              {isRecording ? (isPaused ? "Recording Paused" : "Recording...") : "Record Audio"}
            </h4>
            <p className="text-sm text-gray-500">
              {isRecording 
                ? (isPaused ? "Click to resume recording" : "Click to pause recording")
                : "Start recording your meeting or lecture"}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {(audioUrl || (!isRecording && profile?.id)) && (
            <button
              onClick={playRecording}
              className="p-2 hover:bg-gray-200 rounded-full"
              disabled={isProcessing}
            >
              <Play size={16} className="text-gray-600" />
            </button>
          )}
          
          {isRecording ? (
            <>
              <button
                onClick={isPaused ? resumeRecording : pauseRecording}
                className="p-2 hover:bg-gray-200 rounded-full"
                disabled={isProcessing}
              >
                {isPaused ? <Play size={16} /> : <Pause size={16} />}
              </button>
              <button
                onClick={stopRecording}
                className="p-2 hover:bg-gray-200 rounded-full"
                disabled={isProcessing}
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <button
              onClick={startRecording}
              className="p-2 hover:bg-gray-200 rounded-full"
              disabled={isProcessing}
            >
              <MessageCircle size={16} />
            </button>
          )}
          
          {(audioUrl || (!isRecording && profile?.id)) && (
            <button
              onClick={onProcessRecording}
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
      </div>
      
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} className="hidden" />
      )}
    </div>
  );
};

export default AudioRecorder;
