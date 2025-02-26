
import { Upload } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { useState } from 'react';

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader = ({ profile, isProcessing, isRecording, onClose }: FileUploaderProps) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('File upload started:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    if (file.size > MAX_FILE_SIZE) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Maximum file size is 25MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`,
      });
      return;
    }

    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please upload an audio or video file",
      });
      return;
    }

    if (!profile || !profile.user_type || !profile.field) {
      toast({
        variant: "destructive",
        title: "Profile incomplete",
        description: "Please complete your profile before uploading files",
      });
      return;
    }

    setIsUploading(true);

    try {
      // For video files, we need to extract the audio
      if (file.type.startsWith('video/')) {
        console.log('Processing video file to extract audio');
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const reader = new FileReader();
        
        reader.onload = async () => {
          try {
            const arrayBuffer = reader.result as ArrayBuffer;
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            const audioBlob = await convertAudioBufferToWav(audioBuffer);
            console.log('Video audio extraction complete, processing audio');
            await processAudioFile(audioBlob);
          } catch (error: any) {
            console.error('Error processing video file:', error);
            toast({
              variant: "destructive",
              title: "Error processing video file",
              description: error.message,
            });
            setIsUploading(false);
          }
        };
        
        reader.readAsArrayBuffer(file);
      } else {
        // For audio files, process directly
        console.log('Processing audio file directly');
        await processAudioFile(file);
      }
    } catch (error: any) {
      console.error('File upload error:', error);
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message,
      });
      setIsUploading(false);
    }
  };

  const convertAudioBufferToWav = async (audioBuffer: AudioBuffer): Promise<Blob> => {
    console.log('Converting AudioBuffer to WAV format');
    const numOfChannels = audioBuffer.numberOfChannels;
    const length = audioBuffer.length * numOfChannels * 2;
    const buffer = new ArrayBuffer(44 + length);
    const view = new DataView(buffer);

    const writeString = (view: DataView, offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    // Write WAV header
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + length, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numOfChannels, true);
    view.setUint32(24, audioBuffer.sampleRate, true);
    view.setUint32(28, audioBuffer.sampleRate * 2, true);
    view.setUint16(32, numOfChannels * 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, length, true);

    const offset = 44;
    const channelData = new Float32Array(audioBuffer.length);
    let pos = 0;

    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
      audioBuffer.copyFromChannel(channelData, i);
      for (let j = 0; j < channelData.length; j++) {
        const sample = Math.max(-1, Math.min(1, channelData[j]));
        view.setInt16(pos + offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
        pos += 2;
      }
    }

    console.log('WAV conversion complete');
    return new Blob([buffer], { type: 'audio/wav' });
  };

  const processAudioFile = async (audioFile: Blob) => {
    console.log('Starting audio file processing');
    toast({
      title: "Processing file",
      description: "Your file is being transcribed and summarized...",
    });

    const reader = new FileReader();
    const base64Promise = new Promise<string>((resolve) => {
      reader.onloadend = () => {
        const base64Audio = reader.result as string;
        resolve(base64Audio.split(',')[1]);
      };
    });
    reader.readAsDataURL(audioFile);
    
    const base64Audio = await base64Promise;
    console.log('Audio file converted to base64');

    try {
      console.log('Calling transcribe-audio function');
      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: base64Audio,
          userContext: {
            userType: profile?.user_type,
            field: profile?.field,
            topics: profile?.topics || [],
            ai_preferences: profile?.ai_preferences || {}
          }
        }
      });

      if (error) {
        console.error('Transcription error:', error);
        throw error;
      }

      console.log('Transcription complete, processing response');

      if (data?.transcription && data?.summary) {
        console.log('Creating note with transcription and summary');
        const { error: noteError } = await supabase
          .from('notes')
          .insert({
            title: `File Note ${new Date().toLocaleString()}`,
            content: data.transcription,
            summary: data.summary,
            type: 'audio' as const,
            user_id: profile?.id,
            file_type: audioFile.type
          });

        if (noteError) {
          console.error('Note creation error:', noteError);
          throw noteError;
        }

        toast({
          title: "Note created!",
          description: "Your file has been transcribed and summarized.",
        });

        onClose();
      } else {
        throw new Error('No transcription or summary received');
      }
    } catch (error: any) {
      console.error('Error in processAudioFile:', error);
      toast({
        variant: "destructive",
        title: "Error processing audio",
        description: error.message,
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => document.getElementById('file-upload')?.click()}
        disabled={isProcessing || isRecording || isUploading}
        className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
          <Upload size={20} className="text-indigo-600" />
        </div>
        <div className="text-left">
          <h4 className="font-medium text-gray-900">Upload File</h4>
          <p className="text-sm text-gray-500">
            {isUploading ? "Processing your file..." : "Upload audio or video file (max 25MB)"}
          </p>
        </div>
      </button>
      <input
        type="file"
        id="file-upload"
        accept="audio/*,video/*"
        onChange={handleFileUpload}
        className="hidden"
        disabled={isProcessing || isRecording || isUploading}
      />
    </div>
  );
};

export default FileUploader;
