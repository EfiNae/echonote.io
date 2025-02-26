
import { useState } from 'react';
import { X } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import AudioRecorder from './notes/AudioRecorder';
import FileUploader from './notes/FileUploader';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/hooks/use-toast";

interface CreateNoteDialogProps {
  onClose: () => void;
}

const CreateNoteDialog = ({ onClose }: CreateNoteDialogProps) => {
  const { toast } = useToast();
  const { data: profile } = useProfile();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const processRecording = async () => {
    if (!audioUrl || !profile) return;

    setIsProcessing(true);
    try {
      const audioBlob = await fetch(audioUrl).then(r => r.blob());
      
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          resolve(base64Audio.split(',')[1]);
        };
      });
      reader.readAsDataURL(audioBlob);
      
      const base64Audio = await base64Promise;

      toast({
        title: "Processing audio",
        description: "Your recording is being transcribed and summarized...",
      });

      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: base64Audio,
          userContext: {
            userType: profile.user_type,
            field: profile.field,
            topics: profile.topics,
            ai_preferences: profile.ai_preferences
          }
        }
      });

      if (error) throw error;

      if (data.transcription && data.summary) {
        // Create a new note with the transcription and summary
        const { error: noteError } = await supabase
          .from('notes')
          .insert([{
            title: `Meeting Note ${new Date().toLocaleString()}`,
            content: data.transcription,
            summary: data.summary,
            type: 'audio',
            user_id: profile.id
          }]);

        if (noteError) throw noteError;

        toast({
          title: "Note created!",
          description: "Your recording has been transcribed and summarized.",
        });
      }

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
            <AudioRecorder
              profile={profile}
              isProcessing={isProcessing}
              onProcessRecording={processRecording}
              onClose={onClose}
            />
            
            <FileUploader
              profile={profile}
              isProcessing={isProcessing}
              isRecording={isRecording}
              onClose={onClose}
            />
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
