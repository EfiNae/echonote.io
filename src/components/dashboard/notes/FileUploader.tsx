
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

  const extractAudioFromVideo = async (file: File): Promise<Blob> => {
    console.log('Extracting audio from video...');
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create audio element to decode video's audio
    const audio = document.createElement('audio');
    const mediaSource = URL.createObjectURL(file);
    audio.src = mediaSource;
    
    return new Promise((resolve, reject) => {
      audio.onloadedmetadata = async () => {
        try {
          const mediaRecorder = new MediaRecorder(audioContext.createMediaStreamDestination().stream);
          const audioChunks: Blob[] = [];

          mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              audioChunks.push(event.data);
            }
          };

          mediaRecorder.onstop = () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
            URL.revokeObjectURL(mediaSource);
            resolve(audioBlob);
          };

          const track = audioContext.createMediaElementSource(audio);
          track.connect(audioContext.destination);
          
          mediaRecorder.start();
          audio.play();
          
          audio.onended = () => {
            mediaRecorder.stop();
            track.disconnect();
          };
        } catch (error) {
          URL.revokeObjectURL(mediaSource);
          reject(error);
        }
      };
      
      audio.onerror = (error) => {
        URL.revokeObjectURL(mediaSource);
        reject(error);
      };
    });
  };

  const processAudioInChunks = async (audioBlob: Blob): Promise<string> => {
    const CHUNK_SIZE = 256 * 1024; // 256KB chunks
    const totalChunks = Math.ceil(audioBlob.size / CHUNK_SIZE);
    let base64Audio = '';

    console.log(`Processing audio in ${totalChunks} chunks...`);

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, audioBlob.size);
      const chunk = audioBlob.slice(start, end);
      
      const base64Chunk = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.readAsDataURL(chunk);
      });

      base64Audio += base64Chunk;
      console.log(`Processed chunk ${i + 1}/${totalChunks}`);
    }

    return base64Audio;
  };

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

    if (!profile?.user_type || !profile?.field) {
      toast({
        variant: "destructive",
        title: "Profile incomplete",
        description: "Please complete your profile before uploading files",
      });
      return;
    }

    setIsUploading(true);

    try {
      let audioBlob: Blob;
      
      if (file.type.startsWith('video/')) {
        console.log('Extracting audio from video file');
        audioBlob = await extractAudioFromVideo(file);
      } else {
        audioBlob = file;
      }

      console.log('Processing audio file, size:', audioBlob.size);
      const base64Audio = await processAudioInChunks(audioBlob);
      console.log('Audio processing complete, sending to transcription service');

      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: base64Audio,
          userContext: {
            userType: profile.user_type,
            field: profile.field,
            topics: profile.topics || [],
            ai_preferences: profile.ai_preferences || {}
          }
        }
      });

      if (error) throw error;

      if (data?.transcription && data?.summary) {
        const { error: noteError } = await supabase
          .from('notes')
          .insert({
            title: `File Note ${new Date().toLocaleString()}`,
            content: data.transcription,
            summary: data.summary,
            type: 'audio' as const,
            user_id: profile.id,
            file_type: audioBlob.type
          });

        if (noteError) throw noteError;

        toast({
          title: "Note created!",
          description: "Your file has been transcribed and summarized.",
        });

        onClose();
      } else {
        throw new Error('No transcription or summary received');
      }
    } catch (error: any) {
      console.error('Error processing file:', error);
      toast({
        variant: "destructive",
        title: "Error processing file",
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
