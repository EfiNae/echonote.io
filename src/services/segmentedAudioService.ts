
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { calculateSegmentRanges, SEGMENT_LENGTH_SECONDS, formatTimeRange } from '@/utils/audioSplitter';
import { transcribeAudio } from './transcriptionService';
import { createNote } from './noteService';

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
      
      // Invoke trim-audio function with file metadata and time range
      const { data: segmentData, error: segmentError } = await supabase.functions.invoke('trim-audio', {
        body: {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          startTime: startTime,
          endTime: endTime,
          // Send the file directly as formData in the frontend
          // The function will create a signed URL for CloudConvert
        }
      });
      
      if (segmentError) {
        console.error('Error from trim-audio function:', segmentError);
        throw segmentError;
      }
      
      if (!segmentData?.signedUrl) {
        console.error('No signed URL returned from trim-audio function');
        throw new Error(`Failed to get segment ${i+1} data`);
      }
      
      // Upload the file to the signed URL
      const formData = new FormData();
      formData.append('file', file);
      
      // Use the signed URL to upload the file
      const uploadResponse = await fetch(segmentData.signedUrl, {
        method: 'PUT',
        body: file
      });
      
      if (!uploadResponse.ok) {
        console.error('Error uploading file to signed URL:', await uploadResponse.text());
        throw new Error(`Failed to upload segment ${i+1}`);
      }
      
      // Start the trimming job and wait for completion
      const { data: trimData, error: trimError } = await supabase.functions.invoke('start-trim-job', {
        body: {
          jobId: segmentData.jobId,
          segmentId: i + 1,
          startTime: startTime,
          endTime: endTime
        }
      });
      
      if (trimError) {
        console.error('Error starting trim job:', trimError);
        throw trimError;
      }
      
      // Poll for completion and get the processed audio
      const { data: processedData, error: processedError } = await supabase.functions.invoke('get-processed-segment', {
        body: {
          jobId: segmentData.jobId
        }
      });
      
      if (processedError) {
        console.error('Error getting processed segment:', processedError);
        throw processedError;
      }
      
      // Transcribe the segment
      onSegmentProgress(i + 1, segmentRanges.length, 
        `Transcribing segment ${i + 1}/${segmentRanges.length} (${formatTimeRange(startTime)} - ${formatTimeRange(endTime)})`);
      
      // Download the processed segment
      const processedResponse = await fetch(processedData.downloadUrl);
      if (!processedResponse.ok) {
        throw new Error(`Failed to download processed segment ${i+1}`);
      }
      
      const processedBlob = await processedResponse.blob();
      
      // Convert to base64 for transcription service
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          resolve(base64Audio.split(',')[1]);
        };
      });
      reader.readAsDataURL(processedBlob);
      const base64Audio = await base64Promise;
      
      const segmentResult = await transcribeAudio(
        base64Audio, 
        profile, 
        'audio/mpeg',
        file.type
      );
      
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
