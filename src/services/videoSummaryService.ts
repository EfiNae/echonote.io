import { supabase } from "@/integrations/supabase/client";

export interface ProcessVideoResult {
  success: boolean;
  title: string;
  summary: string;
  transcript: string;
  language: string;
  metadata: {
    videoId: string;
    channel: string;
    duration: string;
    thumbnailUrl: string;
    durationCategory: string;
    learningObjectivesCount: number;
    keyConceptsCount: number;
  };
  structuredData: any;
}

export function validateYouTubeUrl(url: string): { valid: boolean; videoId?: string; error?: string } {
  if (!url?.trim()) return { valid: false, error: 'URL is required' };

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/
  ];

  for (const pattern of patterns) {
    const match = url.trim().match(pattern);
    if (match?.[1]) return { valid: true, videoId: match[1] };
  }

  return { valid: false, error: 'Invalid YouTube URL format' };
}

/**
 * Pre-check if a video has captions available before processing.
 * This provides fast feedback to users without waiting for full processing.
 */
export async function checkVideoCaptionsAvailable(videoId: string): Promise<{
  available: boolean;
  videoTitle?: string;
  channel?: string;
  error?: string;
}> {
  const { data, error } = await supabase.functions.invoke('check-youtube-captions', {
    body: { videoId }
  });

  if (error) {
    return { available: false, error: error.message || 'Failed to check video' };
  }

  return data;
}

export async function processYouTubeVideo(
  videoUrl: string,
  userContext?: string
): Promise<ProcessVideoResult> {
  const { data, error } = await supabase.functions.invoke('process-youtube', {
    body: { videoUrl, userContext }
  });

  if (error) throw new Error(error.message || 'Failed to process video');
  if (data.error) throw new Error(data.error);

  return data as ProcessVideoResult;
}

export async function checkExistingVideoNote(
  videoUrl: string,
  userId: string
): Promise<{ exists: boolean; noteId?: string }> {
  const { data, error } = await supabase
    .from('notes')
    .select('id')
    .eq('user_id', userId)
    .eq('source_url', videoUrl)
    .eq('type', 'youtube')
    .maybeSingle();

  if (error) return { exists: false };
  return { exists: !!data, noteId: data?.id };
}

export async function createVideoNote(
  userId: string,
  videoUrl: string,
  result: ProcessVideoResult
): Promise<string> {
  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: userId,
      title: result.title,
      summary: result.summary,
      content: result.transcript,
      type: 'youtube',
      language: result.language,
      is_rtl: false,
      source_url: videoUrl,
      source_metadata: result.metadata,
      word_count: result.transcript.split(/\s+/).length,
    })
    .select('id')
    .single();

  if (error) throw new Error('Failed to save video summary');
  return data.id;
}

export function getYouTubeThumbnail(
  videoId: string,
  quality: 'default' | 'medium' | 'high' | 'maxres' = 'medium'
): string {
  const map = { default: 'default', medium: 'mqdefault', high: 'hqdefault', maxres: 'maxresdefault' };
  return `https://img.youtube.com/vi/${videoId}/${map[quality]}.jpg`;
}
