
import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import AudioRecorderControls from './AudioRecorderControls';
import { UserProfile } from '@/types/notes';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useToast } from "@/hooks/use-toast";
import { handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';

interface AudioRecorderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  onProcessRecording: (audioUrl: string | null) => Promise<void>;
  onClose: () => void;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({
  profile,
  isProcessing,
  onProcessRecording,
  onClose
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const { 
    isRecording, 
    audioBlob, 
    audioUrl,
    startRecording, 
    stopRecording, 
    clearRecording, 
    recordingTime 
  } = useAudioRecorder(profile);

  const handleProcessRecording = async () => {
    if (!audioBlob) {
      toast({
        variant: "destructive",
        title: "No recording found",
        description: "Please record audio before processing",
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

    setIsUploading(true);
    try {
      // Convert blob to file
      const audioFile = new File([audioBlob], "recording.webm", { type: audioBlob.type });
      
      // Process the file for transcription
      const { transcription, summary } = await handleFileTranscription(audioFile, profile);
      
      // Create note in the database
      await createNote(profile, transcription, summary, audioFile.type);
      
      toast({
        title: "Recording processed successfully!",
        description: "Your recording has been transcribed and saved.",
      });

      // Invalidate notes query to refresh the list
      await queryClient.invalidateQueries({ queryKey: ['notes'] });

      // Close the dialog
      onClose();
    } catch (error: any) {
      console.error('Error processing recording:', error);
      toast({
        variant: "destructive",
        title: "Error processing recording",
        description: error.message || "An unknown error occurred",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium dark:text-white">Record Audio</h3>
      <AudioRecorderControls
        isRecording={isRecording}
        onStartRecording={startRecording}
        onStopRecording={stopRecording}
        onClearRecording={clearRecording}
        recordingTime={recordingTime}
        hasRecording={!!audioBlob}
        isProcessing={isProcessing || isUploading}
        onProcessRecording={handleProcessRecording}
      />
    </div>
  );
};

export default AudioRecorder;
