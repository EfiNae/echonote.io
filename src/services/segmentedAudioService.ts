
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';
import { fileToBase64 } from '@/utils/base64Utils';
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
      
      const base64File = await fileToBase64(file);
      
      const { data: segmentData, error: segmentError } = await supabase.functions.invoke('trim-audio', {
        body: {
          fileName: file.name,
          fileType: file.type,
          startTime: startTime,
          endTime: endTime,
          fileData: base64File
        }
      });
      
      if (segmentError) {
        console.error('Error from trim-audio function:', segmentError);
        throw segmentError;
      }
      
      if (!segmentData?.processedBase64) {
        console.error('No processed base64 data returned from trim-audio function');
        throw new Error(`Failed to get segment ${i+1} data`);
      }
      
      // Transcribe the segment
      onSegmentProgress(i + 1, segmentRanges.length, 
        `Transcribing segment ${i + 1}/${segmentRanges.length} (${formatTimeRange(startTime)} - ${formatTimeRange(endTime)})`);
      
      const segmentResult = await transcribeAudio(
        segmentData.processedBase64, 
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
