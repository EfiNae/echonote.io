
import React, { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';

interface FileUploaderProps {
  profile: UserProfile | null;
  isProcessing: boolean;
  isRecording: boolean;
  onClose: () => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ 
  profile, 
  isProcessing, 
  isRecording,
  onClose 
}) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>("Processing your file...");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setSelectedFile(files[0]);
    }
  };

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        variant: "destructive",
        title: "No file selected",
        description: "Please select a file first",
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
      toast({
        title: "Processing file",
        description: "Your file is being transcribed. This may take a moment...",
      });

      // For large files, we'll provide status updates
      if (selectedFile.size > 25 * 1024 * 1024) {
        setProcessingStatus("Uploading large file to conversion service...");
        
        // Create a listener for status updates from the conversion service
        const statusUpdateInterval = setInterval(() => {
          // Cycle through some informative messages to let the user know it's still working
          setProcessingStatus(prev => {
            const messages = [
              "Converting your file to a supported format...",
              "This might take a few minutes for large files...",
              "Processing audio data...",
              "Preparing for transcription..."
            ];
            
            const currentIndex = messages.indexOf(prev);
            return messages[(currentIndex + 1) % messages.length];
          });
        }, 8000);
        
        // Clean up the interval when done
        const cleanup = () => {
          clearInterval(statusUpdateInterval);
        };
        
        try {
          // Process the file for transcription
          const { transcription, summary } = await handleFileTranscription(selectedFile, profile);
          
          // Create note in the database
          await createNote(profile, transcription, summary, selectedFile.type);
          
          cleanup();
          
          toast({
            title: "File processed successfully!",
            description: "Your file has been transcribed and saved.",
          });
          
          // Close the dialog
          onClose();
          // Reload the notes list
          location.reload();
        } catch (error) {
          cleanup();
          throw error;
        }
      } else {
        // For smaller files, just use the standard processing
        const { transcription, summary } = await handleFileTranscription(selectedFile, profile);
        
        // Create note in the database
        await createNote(profile, transcription, summary, selectedFile.type);
        
        toast({
          title: "File processed successfully!",
          description: "Your file has been transcribed and saved.",
        });
        
        // Close the dialog
        onClose();
        // Reload the notes list
        location.reload();
      }
    } catch (error: any) {
      console.error('Error processing file:', error);
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message || "An unknown error occurred",
      });
    } finally {
      setIsUploading(false);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-medium mb-2">Upload Audio File</h3>
        <p className="text-sm text-gray-500 mb-4">
          Upload an audio file to transcribe and summarize.
        </p>
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="audio/*,video/*"
          className="hidden"
          disabled={isProcessing || isRecording || isUploading}
        />
        
        <div className="flex flex-col sm:flex-row gap-3">
          <FileUploaderButton
            onClick={handleButtonClick}
            isDisabled={isProcessing || isRecording || isUploading}
            isUploading={isUploading}
            processingMessage={processingStatus}
            text="Select File"
          />
          
          <button
            onClick={handleUpload}
            disabled={!selectedFile || isProcessing || isRecording || isUploading}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-colors"
          >
            {isUploading ? "Processing..." : "Upload & Process"}
          </button>
        </div>
        
        {selectedFile && (
          <div className="mt-2 text-sm text-gray-600">
            Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploader;
