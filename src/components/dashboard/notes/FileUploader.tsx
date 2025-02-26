
import { Upload } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader = ({ profile, isProcessing, isRecording, onClose }: FileUploaderProps) => {
  const { toast } = useToast();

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
    }
  };

  return (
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
  );
};

export default FileUploader;
