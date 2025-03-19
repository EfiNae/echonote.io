
// Handles the splitting of audio files into manageable segments for transcription
import { MAX_AUDIO_DURATION } from '@/services/fileUploadService';

export const SEGMENT_LENGTH_SECONDS = 45 * 60; // 45 minutes per segment

/**
 * Determines if audio should be split based on its duration
 */
export const shouldSplitAudio = (durationSeconds: number): boolean => {
  return durationSeconds > SEGMENT_LENGTH_SECONDS;
};

/**
 * Calculates how many segments an audio file needs to be split into
 */
export const calculateSegmentCount = (durationSeconds: number): number => {
  return Math.ceil(durationSeconds / SEGMENT_LENGTH_SECONDS);
};

/**
 * Calculates the time ranges for each segment
 * @returns Array of [startTime, endTime] pairs in seconds
 */
export const calculateSegmentRanges = (durationSeconds: number): [number, number][] => {
  const segmentCount = calculateSegmentCount(durationSeconds);
  const segments: [number, number][] = [];
  
  for (let i = 0; i < segmentCount; i++) {
    const startTime = i * SEGMENT_LENGTH_SECONDS;
    const endTime = Math.min((i + 1) * SEGMENT_LENGTH_SECONDS, durationSeconds);
    segments.push([startTime, endTime]);
  }
  
  return segments;
};

/**
 * Formats time in seconds to a string format for display
 * @returns Time in format MM:SS or HH:MM:SS
 */
export const formatTimeRange = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};
