
import React, { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import FileUploaderButton from './FileUploaderButton';
import { handleFileTranscription } from '@/services/fileUploadService';
import { 
  convertAudioFile, 
  uploadToCloudConvert, 
  checkJobStatus, 
  downloadConvertedFile 
} from '@/services/fileConversionService';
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
  const [conversionProgress, setConversionProgress] = useState(0);
  const [isConverting, setIsConverting] = useState(false);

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
        description: "Your file is being processed. This may take a moment...",
      });

      // For large files or unsupported formats, use the CloudConvert service
      if (selectedFile.size > 25 * 1024 * 1024 || 
          (!selectedFile.type.startsWith('audio/') && !selectedFile.type.startsWith('video/'))) {
        
        setIsConverting(true);
        setProcessingStatus("Preparing file for conversion...");
        
        // Step 1: Initialize conversion job
        const conversionResult = await convertAudioFile(selectedFile);
        
        if (!conversionResult.success || !conversionResult.jobId || !conversionResult.uploadUrl) {
          throw new Error(`Failed to initialize conversion: ${conversionResult.error || 'Unknown error'}`);
        }
        
        setProcessingStatus("Uploading file to conversion service...");
        setConversionProgress(10);
        
        // Step 2: Upload the file to CloudConvert
        const uploadResult = await uploadToCloudConvert(
          selectedFile, 
          conversionResult.uploadUrl, 
          conversionResult.uploadParameters || {}
        );
        
        if (!uploadResult.success) {
          throw new Error(`Failed to upload file: ${uploadResult.error || 'Unknown error'}`);
        }
        
        setProcessingStatus("Converting file to supported format...");
        setConversionProgress(30);
        
        // Step 3: Poll for job completion
        const jobId = conversionResult.jobId;
        let isComplete = false;
        let downloadUrl = '';
        let attempts = 0;
        
        while (!isComplete && attempts < 30) { // Timeout after 30 attempts (5 minutes)
          await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds between checks
          
          const statusResult = await checkJobStatus(jobId);
          
          if (statusResult.success && statusResult.complete && statusResult.downloadUrl) {
            isComplete = true;
            downloadUrl = statusResult.downloadUrl;
            break;
          }
          
          attempts++;
          setConversionProgress(30 + Math.min(attempts * 2, 60)); // Progress from 30% to 90%
          setProcessingStatus(`Converting file (attempt ${attempts})...`);
        }
        
        if (!isComplete || !downloadUrl) {
          throw new Error('File conversion timed out. Please try again or use a smaller file.');
        }
        
        setProcessingStatus("Downloading converted file...");
        setConversionProgress(90);
        
        // Step 4: Download the converted file
        const downloadResult = await downloadConvertedFile(
          downloadUrl, 
          `converted-${selectedFile.name.split('.')[0]}.mp3`
        );
        
        if (!downloadResult.success || !downloadResult.file) {
          throw new Error(`Failed to download converted file: ${downloadResult.error || 'Unknown error'}`);
        }
        
        setProcessingStatus("Transcribing audio...");
        setConversionProgress(95);
        
        // Step 5: Process the downloaded file
        const { transcription, summary } = await handleFileTranscription(downloadResult.file, profile);
        
        // Step 6: Create note in the database
        await createNote(profile, transcription, summary, 'audio/mpeg');
        
        setIsConverting(false);
        setConversionProgress(100);
        
        toast({
          title: "File processed successfully!",
          description: "Your file has been converted, transcribed and saved.",
        });
        
        // Close the dialog
        onClose();
        // Reload the notes list
        location.reload();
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
      setIsConverting(false);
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
        
        {isConverting && (
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div 
                className="bg-indigo-600 h-2.5 rounded-full" 
                style={{ width: `${conversionProgress}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 mt-1">{processingStatus}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploader;
