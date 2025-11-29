import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  extractVideoId,
  fetchVideoMetadata,
} from "../_shared/youtubeTranscript.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { videoId } = await req.json();

    if (!videoId) {
      return new Response(
        JSON.stringify({ available: false, error: "videoId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Checking captions for video: ${videoId}`);

    // Fetch metadata first
    const metadata = await fetchVideoMetadata(videoId);
    if (!metadata) {
      return new Response(
        JSON.stringify({
          available: false,
          error: "Video not found or is private"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check for caption tracks (lightweight check without fetching full transcript)
    const videoPageUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const pageResponse = await fetch(videoPageUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });

    if (!pageResponse.ok) {
      return new Response(
        JSON.stringify({ available: false, error: "Could not access video" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const pageHtml = await pageResponse.text();

    // Check if caption tracks exist
    const captionTrackMatch = pageHtml.match(/"captionTracks":\s*(\[.*?\])/);

    if (!captionTrackMatch) {
      return new Response(
        JSON.stringify({
          available: false,
          videoTitle: metadata.title,
          channel: metadata.channel,
          error: "No captions available for this video"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let captionTracks;
    try {
      captionTracks = JSON.parse(captionTrackMatch[1]);
    } catch {
      return new Response(
        JSON.stringify({ available: false, error: "Could not parse caption data" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!captionTracks || captionTracks.length === 0) {
      return new Response(
        JSON.stringify({
          available: false,
          videoTitle: metadata.title,
          channel: metadata.channel,
          error: "No captions available for this video"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Captions found!
    return new Response(
      JSON.stringify({
        available: true,
        videoTitle: metadata.title,
        channel: metadata.channel,
        thumbnailUrl: metadata.thumbnailUrl,
        captionLanguages: captionTracks.map((t: any) => t.languageCode),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error checking captions:", error);
    return new Response(
      JSON.stringify({ available: false, error: "Failed to check video" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
