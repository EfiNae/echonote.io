
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { UserProfile } from '@/types/notes';
import { 
  convertAudioFile, 
  uploadToCloudConvert, 
  checkJobStatus, 
  downloadConvertedFile,
  checkCloudConvertKey 
} from '@/services/fileConversionService';
import { handleFileTranscription } from '@/services/fileUploadService';
import { createNote } from '@/services/noteService';

export const useFileUpload = (
  profile: UserProfile | null,
  onClose: () => void
) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [isCheckingApiKey, setIsCheckingApiKey] = useState(false);
  const [apiKeyValid, setApiKeyValid] = useState<boolean | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>("Processing your file...");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [keyInfo, setKeyInfo] = useState<any>(null);
  const [errorStatusCode, setErrorStatusCode] = useState<number | null>(null);
  const [jobErrorDetails, setJobErrorDetails] = useState<Array<{operation: string, errors: string}> | null>(null);

  const checkApiKey = async () => {
    setIsCheckingApiKey(true);
    try {
      const result = await checkCloudConvertKey();
      setApiKeyValid(result.success);
      
      if (!result.success) {
        setErrorDetails(result.error || "CloudConvert API key validation failed");
        setKeyInfo(result.keyInfo || null);
        setErrorStatusCode(result.statusCode || null);
        console.error("CloudConvert API key validation failed:", result);
      } else {
        console.log("CloudConvert API key validated successfully:", result.accountInfo);
      }
    } catch (error) {
      console.error("Error checking CloudConvert API key:", error);
      setApiKeyValid(false);
    } finally {
      setIsCheckingApiKey(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setSelectedFile(files[0]);
    }
  };

  const resetState = () => {
    setIsUploading(false);
    setSelectedFile(null);
    setConversionProgress(0);
    setErrorDetails(null);
    setJobErrorDetails(null);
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

    if (apiKeyValid === false) {
      toast({
        variant: "destructive",
        title: "CloudConvert API key invalid",
        description: "Please check your CloudConvert API key in Supabase Edge Function Secrets",
      });
      return;
    }

    setIsUploading(true);
    setConversionProgress(0);
    setErrorDetails(null);
    setJobErrorDetails(null);
    
    try {
      toast({
        title: "Processing file",
        description: "Your file is being processed. This may take a moment...",
      });

      // Always use CloudConvert for all files regardless of size or type
      console.log("Starting CloudConvert process for file:", {
        fileName: selectedFile.name,
        fileSize: `${(selectedFile.size / 1024 / 1024).toFixed(2)}MB`,
        fileType: selectedFile.type
      });
      
      setProcessingStatus("Preparing file for conversion...");
      setConversionProgress(5);
      
      // Step 1: Initialize conversion job
      const conversionResult = await convertAudioFile(selectedFile);
      
      if (!conversionResult.success || !conversionResult.jobId || !conversionResult.uploadUrl) {
        console.error("Conversion initialization failed:", conversionResult);
        throw new Error(`Failed to initialize conversion: ${conversionResult.error || 'Unknown error'}`);
      }
      
      console.log("Conversion job initialized:", {
        jobId: conversionResult.jobId,
        hasUploadUrl: !!conversionResult.uploadUrl
      });
      
      setProcessingStatus("Uploading file to conversion service...");
      setConversionProgress(10);
      
      // Step 2: Upload the file to CloudConvert
      const uploadResult = await uploadToCloudConvert(
        selectedFile, 
        conversionResult.uploadUrl, 
        conversionResult.uploadParameters || {}
      );
      
      if (!uploadResult.success) {
        console.error("File upload to CloudConvert failed:", uploadResult);
        throw new Error(`Failed to upload file: ${uploadResult.error || 'Unknown error'}`);
      }
      
      console.log("File uploaded successfully to CloudConvert");
      
      setProcessingStatus("Converting file to MP3 format...");
      setConversionProgress(30);
      
      // Step 3: Poll for job completion
      const jobId = conversionResult.jobId;
      let isComplete = false;
      let downloadUrl = '';
      let attempts = 0;
      
      while (!isComplete && attempts < 30) { // Timeout after 30 attempts (5 minutes)
        await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds between checks
        
        const statusResult = await checkJobStatus(jobId);
        console.log("Job status check attempt", attempts + 1, ":", statusResult);
        
        if (statusResult.error && statusResult.errorDetails) {
          setJobErrorDetails(statusResult.errorDetails);
          console.error("Job encountered errors:", statusResult.errorDetails);
          throw new Error(`Conversion error: ${statusResult.errorDetails.map(e => e.errors).join(', ')}`);
        }
        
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
        console.error("File conversion timed out after", attempts, "attempts");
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
        console.error("File download failed:", downloadResult);
        throw new Error(`Failed to download converted file: ${downloadResult.error || 'Unknown error'}`);
      }
      
      console.log("File downloaded successfully:", {
        fileName: downloadResult.file.name,
        fileSize: `${(downloadResult.file.size / 1024 / 1024).toFixed(2)}MB`,
        fileType: downloadResult.file.type
      });
      
      setProcessingStatus("Transcribing audio...");
      setConversionProgress(95);
      
      // Step 5: Process the downloaded file
      const { transcription, summary, language, isRTL } = await handleFileTranscription(downloadResult.file, profile);
      
      // Step 6: Create note in the database
      await createNote(profile, transcription, summary, 'audio/mpeg', language, isRTL);
      
      setConversionProgress(100);
      
      toast({
        title: "File processed successfully!",
        description: "Your file has been converted, transcribed and saved.",
      });
      
      // Close the dialog
      onClose();
      // Reload the notes list
      location.reload();
    } catch (error: any) {
      console.error('Error processing file:', error);
      setErrorDetails(error.message || "An unknown error occurred");
      toast({
        variant: "destructive",
        title: "Error processing file",
        description: error.message || "An unknown error occurred",
      });
    } finally {
      resetState();
    }
  };

  return {
    isUploading,
    isCheckingApiKey,
    apiKeyValid,
    processingStatus,
    selectedFile,
    conversionProgress,
    errorDetails,
    keyInfo,
    errorStatusCode,
    jobErrorDetails,
    checkApiKey,
    handleFileChange,
    handleUpload,
    setSelectedFile
  };
};
