/**
 * YouTube Transcript Fetcher
 * Fetches publicly available caption data without violating ToS.
 */

interface TranscriptSegment {
  text: string;
  start: number;
  duration: number;
}

interface TranscriptResult {
  transcript: string;
  segments: TranscriptSegment[];
  language: string;
}

interface VideoMetadata {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnailUrl: string;
}

/**
 * Extract video ID from various YouTube URL formats
 */
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * Fetch video metadata using oEmbed API (no API key required)
 */
export async function fetchVideoMetadata(videoId: string): Promise<VideoMetadata | null> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const response = await fetch(oembedUrl);

    if (!response.ok) return null;

    const data = await response.json();

    return {
      videoId,
      title: data.title || 'Untitled Video',
      channel: data.author_name || 'Unknown Channel',
      duration: '',
      thumbnailUrl: data.thumbnail_url || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
    };
  } catch (error) {
    console.error('Error fetching video metadata:', error);
    return null;
  }
}

/**
 * Fetch transcript from YouTube's public caption tracks
 */
export async function fetchYouTubeTranscript(videoId: string): Promise<TranscriptResult | null> {
  try {
    const videoPageUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const pageResponse = await fetch(videoPageUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });

    if (!pageResponse.ok) return null;

    const pageHtml = await pageResponse.text();

    // Extract caption tracks
    const captionTrackMatch = pageHtml.match(/"captionTracks":\s*(\[.*?\])/);
    if (!captionTrackMatch) return null;

    let captionTracks;
    try {
      captionTracks = JSON.parse(captionTrackMatch[1]);
    } catch {
      return null;
    }

    if (!captionTracks?.length) return null;

    // Prefer English
    const selectedTrack = captionTracks.find((t: any) =>
      t.languageCode === 'en' || t.languageCode?.startsWith('en')
    ) || captionTracks[0];

    const transcriptResponse = await fetch(selectedTrack.baseUrl);
    if (!transcriptResponse.ok) return null;

    const transcriptXml = await transcriptResponse.text();

    // Parse XML
    const segments: TranscriptSegment[] = [];
    const textMatches = transcriptXml.matchAll(/<text start="([^"]+)" dur="([^"]+)"[^>]*>([^<]*)<\/text>/g);

    for (const match of textMatches) {
      const text = decodeXmlEntities(match[3]);
      if (text.trim()) {
        segments.push({
          start: parseFloat(match[1]),
          duration: parseFloat(match[2]),
          text: text.trim()
        });
      }
    }

    if (!segments.length) return null;

    return {
      transcript: segments.map(s => s.text).join(' '),
      segments,
      language: selectedTrack.languageCode || 'en'
    };
  } catch (error) {
    console.error('Error fetching transcript:', error);
    return null;
  }
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/\\n/g, ' ')
    .replace(/\s+/g, ' ');
}

export function estimateDuration(segments: TranscriptSegment[]): string {
  if (!segments.length) return 'Unknown';

  const lastSegment = segments[segments.length - 1];
  const totalSeconds = Math.ceil(lastSegment.start + lastSegment.duration);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function categorizeDuration(segments: TranscriptSegment[]): 'short' | 'medium' | 'long' | 'extended' {
  if (!segments.length) return 'medium';

  const lastSegment = segments[segments.length - 1];
  const totalMinutes = (lastSegment.start + lastSegment.duration) / 60;

  if (totalMinutes < 15) return 'short';
  if (totalMinutes < 60) return 'medium';
  if (totalMinutes < 240) return 'long';
  return 'extended';
}
