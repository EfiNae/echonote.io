
import { useState } from 'react';
import { X } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import AudioRecorder from './notes/AudioRecorder';
import FileUploader from './notes/FileUploader';
import { useToast } from "@/hooks/use-toast";

interface CreateNoteDialogProps {
  isOpen?: boolean;
  onClose: () => void;
  onNoteCreated?: () => void;
}

const CreateNoteDialog = ({ isOpen, onClose, onNoteCreated }: CreateNoteDialogProps) => {
  const { toast } = useToast();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  // If dialog is not open, don't render anything
  if (!isOpen) return null;

  const processRecording = async (audioUrl: string | null) => {
    if (!audioUrl) {
      toast({
        variant: "destructive",
        title: "Missing recording",
        description: "Please record or upload audio first",
      });
      return;
    }

    if (!profile) {
      toast({
        variant: "destructive",
        title: "Profile not loaded",
        description: "Please wait for your profile to load or try refreshing",
      });
      return;
    }

    // This function is now handled directly within the AudioRecorder component
    console.log('processRecording called with audioUrl:', audioUrl);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Create New Note</h3>
            <button 
              onClick={onClose}
              className="text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-100"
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
            <div className="mt-4 text-center text-sm text-gray-500 dark:text-gray-300">
              Processing your audio... This may take a moment.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateNoteDialog;
