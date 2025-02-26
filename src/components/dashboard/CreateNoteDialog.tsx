
import { useState } from 'react';
import { X } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import AudioRecorder from './notes/AudioRecorder';
import FileUploader from './notes/FileUploader';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { SUMMARY_LENGTH_OPTIONS, SummaryLengthOption } from '@/types/notes';

interface CreateNoteDialogProps {
  onClose: () => void;
}

const CreateNoteDialog = ({ onClose }: CreateNoteDialogProps) => {
  const { toast } = useToast();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [isProcessing, setIsProcessing] = useState(false);
  const [summaryLength, setSummaryLength] = useState<SummaryLengthOption>(SUMMARY_LENGTH_OPTIONS[1]); // Default to balanced

  const processRecording = async (audioUrl: string | null) => {
    console.log('processRecording started with summary option:', {
      value: summaryLength.value,
      instruction: summaryLength.openaiInstruction
    });
    console.log('Profile state:', { profile, isLoading: profileLoading });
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

    if (!profile.user_type || !profile.field) {
      console.log('Stopping due to incomplete profile:', profile);
      toast({
        variant: "destructive",
        title: "Incomplete profile",
        description: "Your profile is missing required information",
      });
      return;
    }

    setIsProcessing(true);
    try {
      console.log('Fetching audio data...');
      const audioResponse = await fetch(audioUrl);
      console.log('Audio fetch response status:', audioResponse.status);
      const audioBlob = await audioResponse.blob();
      console.log('Audio blob size:', audioBlob.size, 'bytes');
      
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

      console.log('Calling transcribe-audio function with context:', {
        userType: profile.user_type,
        field: profile.field,
        hasTopics: Boolean(profile.topics),
        hasPreferences: Boolean(profile.ai_preferences),
        summaryLength: summaryLength.value,
        summaryInstruction: summaryLength.openaiInstruction
      });

      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: {
          audioData: base64Audio,
          userContext: {
            userType: profile.user_type,
            field: profile.field,
            topics: profile.topics || [],
            ai_preferences: profile.ai_preferences || {},
            summaryLength: summaryLength.value,
            summaryInstruction: summaryLength.openaiInstruction
          }
        }
      });

      if (error) {
        console.error('Transcription error:', error);
        throw error;
      }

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
            user_id: profile.id,
            summary_length: summaryLength.value
          }]);

        if (noteError) {
          console.error('Note creation error:', noteError);
          throw noteError;
        }

        toast({
          title: "Note created!",
          description: "Your recording has been transcribed and summarized.",
        });

        onClose();
      } else {
        throw new Error('No transcription or summary received');
      }
    } catch (error: any) {
      console.error('Error in processRecording:', error);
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
          
          <div className="space-y-6">
            <div className="space-y-3">
              <Label className="text-sm font-medium text-gray-700">
                Summary Length
              </Label>
              <RadioGroup
                value={summaryLength.value}
                onValueChange={(value) => {
                  const option = SUMMARY_LENGTH_OPTIONS.find(opt => opt.value === value);
                  if (option) setSummaryLength(option);
                }}
                className="grid gap-4"
              >
                {SUMMARY_LENGTH_OPTIONS.map((option) => (
                  <div key={option.value} className="flex items-start space-x-3">
                    <RadioGroupItem value={option.value} id={option.value} />
                    <div className="grid gap-1.5">
                      <Label htmlFor={option.value} className="font-medium">
                        {option.label}
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        {option.description}
                      </p>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </div>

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
              summaryLength={summaryLength}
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
