
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { calculateSegmentRanges, SEGMENT_LENGTH_SECONDS, formatTimeRange } from '@/utils/audioSplitter';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';
import { blobToBase64 } from '@/utils/base64Utils';

interface SegmentResult {
  transcription: string;
  summary: string;
  language?: string;
  isRTL: boolean;
  range: [number, number];
}

/**
 * Processes an audio file by splitting it into segments and transcribing each one
 */
export const processLongAudio = async (
  file: File,
  profile: UserProfile,
  durationSeconds: number,
  onSegmentProgress: (segment: number, total: number, message: string) => void,
): Promise<{ transcription: string; summary: string; language?: string; isRTL: boolean }> => {
  const segmentRanges = calculateSegmentRanges(durationSeconds);
  console.log(`Splitting audio into ${segmentRanges.length} segments:`, segmentRanges);
  
  const results: SegmentResult[] = [];
  let primaryLanguage: string | undefined;
  let isRTL = false;
  
  for (let i = 0; i < segmentRanges.length; i++) {
    const [startTime, endTime] = segmentRanges[i];
    onSegmentProgress(i + 1, segmentRanges.length, 
      `Processing segment ${i + 1}/${segmentRanges.length} (${formatTimeRange(startTime)} - ${formatTimeRange(endTime)})`);
    
    try {
      // Request segment trimming from CloudConvert
      console.log(`Requesting trim of segment ${i+1}: ${startTime}s to ${endTime}s`);
      
      // Invoke trim-audio function to set up the trimming job
      const { data: trimData, error: trimError } = await supabase.functions.invoke('trim-audio', {
        body: {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          startTime: startTime,
          endTime: endTime
        }
      });
      
      if (trimError) {
        console.error('Error from trim-audio function:', trimError);
        throw new Error(`Failed to set up segment processing: ${trimError.message}`);
      }
      
      if (!trimData?.uploadUrl || !trimData?.uploadFormData || !trimData?.jobId) {
        console.error('Invalid response from trim-audio function:', trimData);
        throw new Error(`Invalid response from trim-audio function for segment ${i+1}`);
      }
      
      console.log(`CloudConvert job created for segment ${i+1}:`, trimData.jobId);
      
      // Upload the file directly to CloudConvert
      const formData = new FormData();
      
      // Add all form parameters
      for (const [key, value] of Object.entries(trimData.uploadFormData)) {
        formData.append(key, value as string);
      }
      
      // Add the file
      formData.append('file', file);
      
      // Upload to CloudConvert
      console.log(`Uploading file to CloudConvert for segment ${i+1}`);
      const uploadResponse = await fetch(trimData.uploadUrl, {
        method: 'POST',
        body: formData
      });
      
      if (!uploadResponse.ok) {
        const responseText = await uploadResponse.text();
        console.error(`Error uploading file to CloudConvert for segment ${i+1}:`, responseText);
        throw new Error(`Failed to upload segment ${i+1}: ${uploadResponse.status} ${responseText}`);
      }
      
      console.log(`File uploaded to CloudConvert for segment ${i+1}`);
      
      // Start the trimming job
      console.log(`Starting job for segment ${i+1}`);
      const { data: startJobData, error: startJobError } = await supabase.functions.invoke('start-trim-job', {
        body: {
          jobId: trimData.jobId,
          segmentId: i + 1,
          startTime: startTime,
          endTime: endTime
        }
      });
      
      if (startJobError) {
        console.error(`Error starting trim job for segment ${i+1}:`, startJobError);
        throw new Error(`Failed to start processing for segment ${i+1}: ${startJobError.message}`);
      }
      
      console.log(`Job started for segment ${i+1}:`, startJobData);
      
      // Poll for completion and get the processed audio
      console.log(`Polling for job completion for segment ${i+1}`);
      const { data: processedData, error: processedError } = await supabase.functions.invoke('get-processed-segment', {
        body: {
          jobId: trimData.jobId
        }
      });
      
      if (processedError) {
        console.error(`Error getting processed segment ${i+1}:`, processedError);
        throw new Error(`Failed to get processed data for segment ${i+1}: ${processedError.message}`);
      }
      
      if (!processedData?.downloadUrl) {
        console.error(`No download URL returned for segment ${i+1}:`, processedData);
        throw new Error(`Failed to get download URL for segment ${i+1}`);
      }
      
      console.log(`Got download URL for segment ${i+1}:`, processedData.downloadUrl);
      
      // Transcribe the segment
      onSegmentProgress(i + 1, segmentRanges.length, 
        `Transcribing segment ${i + 1}/${segmentRanges.length} (${formatTimeRange(startTime)} - ${formatTimeRange(endTime)})`);
      
      // Download the processed segment
      console.log(`Downloading processed segment ${i+1}`);
      const processedResponse = await fetch(processedData.downloadUrl);
      if (!processedResponse.ok) {
        throw new Error(`Failed to download processed segment ${i+1}: ${processedResponse.status}`);
      }
      
      const processedBlob = await processedResponse.blob();
      console.log(`Downloaded processed segment ${i+1}, size: ${processedBlob.size} bytes`);
      
      // Convert to base64 for transcription service
      const base64Data = await blobToBase64(processedBlob);
      
      console.log(`Transcribing segment ${i+1}`);
      const segmentResult = await transcribeAudio(
        base64Data.split(',')[1], // Remove the data URL prefix
        profile, 
        'audio/mpeg',
        file.type
      );
      
      console.log(`Transcribed segment ${i+1}`, {
        transcriptionLength: segmentResult.transcription.length,
        summaryLength: segmentResult.summary.length,
        language: segmentResult.language
      });
      
      results.push({
        ...segmentResult,
        range: [startTime, endTime]
      });
      
      // Store the language of the first segment as the primary language
      if (i === 0 && segmentResult.language) {
        primaryLanguage = segmentResult.language;
        isRTL = segmentResult.isRTL;
      }
      
    } catch (error) {
      console.error(`Error processing segment ${i+1}:`, error);
      throw new Error(`Failed to process segment ${i+1}: ${error.message}`);
    }
  }
  
  // Combine all transcriptions and summaries
  const combinedTranscription = results.map(r => 
    `=== ${formatTimeRange(r.range[0])} - ${formatTimeRange(r.range[1])} ===\n${r.transcription}`
  ).join('\n\n');
  
  const combinedSummary = results.map(r => 
    `=== ${formatTimeRange(r.range[0])} - ${formatTimeRange(r.range[1])} ===\n${r.summary}`
  ).join('\n\n');
  
  return {
    transcription: combinedTranscription,
    summary: combinedSummary,
    language: primaryLanguage,
    isRTL: isRTL
  };
};
