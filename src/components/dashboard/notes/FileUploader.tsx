
import React, { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';
import ErrorMessage from '@/components/shared/ErrorMessage';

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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setSelectedFile(files[0]);
      // Reset any previous error
      setErrorMessage(null);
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

    // Check file size
    const fileSizeMB = selectedFile.size / (1024 * 1024);
    console.log(`File size: ${fileSizeMB.toFixed(2)}MB - ${selectedFile.name}`);
    
    if (fileSizeMB > 25) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: "Please upload an audio file smaller than 25MB",
      });
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    
    try {
      toast({
        title: "Processing file",
        description: "Your file is being transcribed. This may take a moment...",
      });

      // Process the file for transcription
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
    } catch (error: any) {
      console.error('Error processing file:', error);
      
      setErrorMessage(error.message || "An unknown error occurred");
      
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message || "An unknown error occurred",
      });
    } finally {
      setIsUploading(false);
      // Don't reset selected file on error so user can see what file had the issue
      if (!errorMessage && fileInputRef.current) {
        fileInputRef.current.value = '';
        setSelectedFile(null);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-medium mb-2">Upload Audio File</h3>
        <p className="text-sm text-gray-500 mb-4">
          Upload an audio file (max 25MB) to transcribe and summarize.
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
        
        {errorMessage && (
          <div className="mt-4">
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              <p className="font-medium mb-1">Error processing file:</p>
              <p>{errorMessage}</p>
              <p className="mt-2 text-xs text-gray-600">
                Tip: Try with a smaller audio file or a different format.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploader;
