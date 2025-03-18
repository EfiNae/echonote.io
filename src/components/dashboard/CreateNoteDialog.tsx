
import { useState } from 'react';
import { X } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import AudioRecorder from './notes/AudioRecorder';
import FileUploader from './notes/FileUploader';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/hooks/use-toast";
import ProcessingStatus from './notes/ProcessingStatus';

interface CreateNoteDialogProps {
  onClose: () => void;
  onNoteCreated?: () => void;
}

const CreateNoteDialog = ({ onClose, onNoteCreated }: CreateNoteDialogProps) => {
  const { toast } = useToast();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingTitle, setProcessingTitle] = useState('');
  const [processingError, setProcessingError] = useState<string | null>(null);

  const processRecording = async (audioUrl: string | null) => {
    console.log('processRecording started');
    console.log('Audio URL state:', audioUrl);
    console.log('Processing state:', isProcessing);

    if (!audioUrl) {
      console.log('Stopping due to missing audio URL');
      toast({
        variant: "destructive",
        title: "Missing recording",
        description: "Please record or upload audio first",
      });
      return;
    }

    if (!profile) {
      console.log('Stopping due to missing profile');
      toast({
        variant: "destructive",
        title: "Profile not loaded",
        description: "Please wait for your profile to load or try refreshing",
      });
      return;
    }

    setIsProcessing(true);
    setProcessingError(null);
    setProcessingTitle('Preparing recording');
    setProcessingProgress(10);
    
    try {
      console.log('Fetching audio data...');
      const audioResponse = await fetch(audioUrl);
      console.log('Audio fetch response status:', audioResponse.status);
      const audioBlob = await audioResponse.blob();
      console.log('Audio blob size:', audioBlob.size, 'bytes');
      
      setProcessingTitle('Converting audio data');
      setProcessingProgress(30);
      
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          resolve(base64Audio.split(',')[1]);
        };
      });
      reader.readAsDataURL(audioBlob);
      
      const base64Audio = await base64Promise;
      console.log('Base64 audio length:', base64Audio.length);

      toast({
        title: "Processing audio",
        description: "Your recording is being transcribed and summarized...",
      });

      setProcessingTitle('Transcribing audio');
      setProcessingProgress(50);
      
      console.log('Calling transcribe-audio function');

      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: base64Audio
        }
      });

      if (error) {
        console.error('Transcription error:', error);
        throw error;
      }

      setProcessingTitle('Generating summary');
      setProcessingProgress(80);
      
      console.log('Transcription response:', data);

      if (data?.transcription && data?.summary) {
        console.log('Creating note...');
        const { error: noteError } = await supabase
          .from('notes')
          .insert([{
            title: `Meeting Note ${new Date().toLocaleString()}`,
            content: data.transcription,
            summary: data.summary,
            type: 'audio',
            user_id: profile.id
          }]);

        if (noteError) {
          console.error('Note creation error:', noteError);
          throw noteError;
        }

        setProcessingTitle('Note created successfully');
        setProcessingProgress(100);
        
        toast({
          title: "Note created!",
          description: "Your recording has been transcribed and summarized.",
        });

        // Call the onNoteCreated callback if provided
        if (onNoteCreated) {
          onNoteCreated();
        } else {
          setTimeout(() => {
            onClose();
          }, 1000);
        }
      } else {
        throw new Error('No transcription or summary received');
      }
    } catch (error: any) {
      console.error('Error in processRecording:', error);
      setProcessingProgress(0);
      setProcessingError(error.message || 'An unknown error occurred during processing');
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
              isRecording={false}
              onClose={onClose}
            />
            
            <ProcessingStatus 
              title={processingTitle}
              progress={processingProgress}
              isVisible={(isProcessing && processingProgress > 0 && processingProgress < 100) || !!processingError}
              error={processingError}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateNoteDialog;
