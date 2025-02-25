
import { useState, useRef } from 'react';
import { X, MessageCircle, Upload } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

interface CreateNoteDialogProps {
  onClose: () => void;
}

const CreateNoteDialog = ({ onClose }: CreateNoteDialogProps) => {
  const { toast } = useToast();
  const { data: profile } = useProfile();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await processAudioBlob(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      toast({
        title: "Recording started",
        description: "Speak clearly into your microphone",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error starting recording",
        description: error.message,
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const processAudioBlob = async (audioBlob: Blob) => {
    setIsProcessing(true);
    try {
      // Convert Blob to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          resolve(base64Audio.split(',')[1]); // Remove data URL prefix
        };
      });
      reader.readAsDataURL(audioBlob);
      
      const base64Audio = await base64Promise;

      // Send to edge function
      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: base64Audio,
          userContext: {
            userType: profile?.user_type,
            field: profile?.field
          }
        }
      });

      if (error) throw error;

      toast({
        title: "Note created!",
        description: "Your recording has been transcribed and summarized.",
      });

      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error processing audio",
        description: error.message,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please upload an audio or video file",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          resolve(base64Audio.split(',')[1]);
        };
      });
      reader.readAsDataURL(file);
      
      const base64Audio = await base64Promise;

      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: base64Audio,
          userContext: {
            userType: profile?.user_type,
            field: profile?.field
          }
        }
      });

      if (error) throw error;

      toast({
        title: "Note created!",
        description: "Your file has been transcribed and summarized.",
      });

      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-gray-800">Create New Note</h3>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
              disabled={isProcessing}
            >
              <X size={20} />
            </button>
          </div>
          
          <div className="space-y-4">
            <button 
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
                <MessageCircle size={20} className="text-indigo-600" />
              </div>
              <div className="text-left flex-1">
                <h4 className="font-medium text-gray-900">
                  {isRecording ? "Stop Recording" : "Record Audio"}
                </h4>
                <p className="text-sm text-gray-500">
                  {isRecording 
                    ? "Click to stop recording" 
                    : "Start recording your meeting or lecture"}
                </p>
              </div>
              {isRecording && (
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse mr-2" />
              )}
            </button>
            
            <div className="relative">
              <button 
                onClick={() => document.getElementById('file-upload')?.click()}
                disabled={isProcessing || isRecording}
                className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
                  <Upload size={20} className="text-indigo-600" />
                </div>
                <div className="text-left">
                  <h4 className="font-medium text-gray-900">Upload File</h4>
                  <p className="text-sm text-gray-500">Upload audio or video file</p>
                </div>
              </button>
              <input
                type="file"
                id="file-upload"
                accept="audio/*,video/*"
                onChange={handleFileUpload}
                className="hidden"
                disabled={isProcessing || isRecording}
              />
            </div>
          </div>

          {isProcessing && (
            <div className="mt-4 text-center text-sm text-gray-500">
              Processing your audio... This may take a moment.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateNoteDialog;
