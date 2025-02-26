
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { MAX_FILE_SIZE, handleFileTranscription, createNote } from '@/services/fileUploadService';

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader = ({ profile, isProcessing, isRecording, onClose }: FileUploaderProps) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [summaryLength, setSummaryLength] = useState<'concise' | 'balanced' | 'detailed'>('balanced');

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Maximum file size is 25MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`,
      });
      return false;
    }

    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please upload an audio or video file",
      });
      return false;
    }

    if (!profile?.user_type || !profile?.field) {
      toast({
        variant: "destructive",
        title: "Profile incomplete",
        description: "Please complete your profile before uploading files",
      });
      return false;
    }

    return true;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('File upload started:', {
      name: file.name,
      type: file.type,
      size: file.size,
      summaryLength
    });

    if (!validateFile(file)) return;

    setIsUploading(true);

    try {
      const { transcription, summary } = await handleFileTranscription(file, profile!, summaryLength);
      await createNote(profile!, transcription, summary, file.type, summaryLength);

      toast({
        title: "Note created!",
        description: "Your file has been transcribed and summarized.",
      });

      onClose();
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
    <div className="space-y-6">
      <div className="space-y-3">
        <Label htmlFor="summary-length" className="text-sm font-medium">
          Summary Length
        </Label>
        <RadioGroup
          defaultValue="balanced"
          className="grid grid-cols-3 gap-4"
          value={summaryLength}
          onValueChange={(value: 'concise' | 'balanced' | 'detailed') => setSummaryLength(value)}
        >
          <div>
            <RadioGroupItem
              value="concise"
              id="concise"
              className="peer sr-only"
            />
            <Label
              htmlFor="concise"
              className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
            >
              Concise
            </Label>
          </div>
          <div>
            <RadioGroupItem
              value="balanced"
              id="balanced"
              className="peer sr-only"
            />
            <Label
              htmlFor="balanced"
              className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
            >
              Balanced
            </Label>
          </div>
          <div>
            <RadioGroupItem
              value="detailed"
              id="detailed"
              className="peer sr-only"
            />
            <Label
              htmlFor="detailed"
              className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
            >
              Detailed
            </Label>
          </div>
        </RadioGroup>
      </div>

      <div className="relative">
        <FileUploaderButton
          isDisabled={isProcessing || isRecording || isUploading}
          isUploading={isUploading}
          onClick={() => document.getElementById('file-upload')?.click()}
        />
        <input
          type="file"
          id="file-upload"
          accept="audio/*,video/*"
          onChange={handleFileUpload}
          className="hidden"
          disabled={isProcessing || isRecording || isUploading}
        />
      </div>
    </div>
  );
};

export default FileUploader;

