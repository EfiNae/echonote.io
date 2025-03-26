
import React, { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { handleFileTranscription, MAX_FILE_SIZE } from '@/services/fileUploadService';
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

  // Calculate max file size in MB for display
  const maxFileSizeMB = MAX_FILE_SIZE / (1024 * 1024);
  
  // Max size before chunking is needed (23MB)
  const maxDirectProcessSizeMB = 23;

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
    
    if (fileSizeMB > maxFileSizeMB) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: `Please upload an audio file smaller than ${maxFileSizeMB}MB`,
        duration: 8000,
      });
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    
    try {
      // Determine if this file will be chunked
      const willBeChunked = fileSizeMB > maxDirectProcessSizeMB;
      
      toast({
        title: "Processing file",
        description: `Your file (${fileSizeMB.toFixed(2)}MB) is being transcribed. ${willBeChunked ? "Since this is a large file, it will be processed in chunks. " : ""}This may take a few minutes...`,
        duration: 15000,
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
        duration: 15000,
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
          Upload an audio file (max {maxFileSizeMB}MB) to transcribe and summarize. Files over {maxDirectProcessSizeMB}MB will be processed in chunks.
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
            {selectedFile.size > maxDirectProcessSizeMB * 1024 * 1024 && (
              <span className="block text-amber-600 font-medium mt-1">
                This file will be processed in chunks because it's larger than {maxDirectProcessSizeMB}MB.
              </span>
            )}
          </div>
        )}
        
        {errorMessage && (
          <div className="mt-4">
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              <p className="font-medium mb-1">Error processing file:</p>
              <p>{errorMessage}</p>
              <div className="mt-2 text-xs text-gray-600">
                Tips:
                <ul className="list-disc ml-5 mt-1">
                  <li>Try with a smaller audio file (under 25MB)</li>
                  <li>Try converting to MP3 format which is more efficient</li>
                  <li>For longer recordings, consider splitting the file</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploader;
