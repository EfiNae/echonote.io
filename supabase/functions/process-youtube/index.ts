import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  extractVideoId,
  fetchVideoMetadata,
  fetchYouTubeTranscript,
  estimateDuration,
  categorizeDuration,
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
    const { videoUrl, userContext } = await req.json();

    if (!videoUrl) {
      return new Response(
        JSON.stringify({ error: "videoUrl is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const videoId = extractVideoId(videoUrl);
    if (!videoId) {
      return new Response(
        JSON.stringify({ error: "Invalid YouTube URL" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Processing video: ${videoId}`);

    // Fetch metadata
    const metadata = await fetchVideoMetadata(videoId);
    if (!metadata) {
      return new Response(
        JSON.stringify({ error: "Could not fetch video metadata. Video may be private." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch transcript
    const transcriptResult = await fetchYouTubeTranscript(videoId);
    if (!transcriptResult) {
      return new Response(
        JSON.stringify({
          error: "No transcript available",
          details: "This video doesn't have captions. Try a video with auto-generated or manual captions."
        }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    metadata.duration = estimateDuration(transcriptResult.segments);
    const durationCategory = categorizeDuration(transcriptResult.segments);

    // Get prompt from database
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: promptData, error: promptError } = await supabase
      .from("system_prompts")
      .select("content")
      .eq("id", "video_summary")
      .single();

    if (promptError || !promptData) {
      console.error("Failed to fetch prompt:", promptError);
      return new Response(
        JSON.stringify({ error: "System configuration error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Prepare for LLM (GPT-5-nano can handle up to 272K tokens, so we don't need to truncate most videos)
    const transcriptForLLM = transcriptResult.transcript.length > 200000
      ? transcriptResult.transcript.substring(0, 200000) + "\n\n[Truncated - video is very long]"
      : transcriptResult.transcript;

    const userMessage = `
VIDEO METADATA:
- Title: ${metadata.title}
- Channel: ${metadata.channel}
- Duration: ${metadata.duration}
- Duration Category: ${durationCategory}

${userContext ? `USER CONTEXT: ${userContext}\n` : ""}

TRANSCRIPT:
${transcriptForLLM}
    `.trim();

    // Call OpenAI with GPT-5-nano
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      return new Response(
        JSON.stringify({ error: "OpenAI not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Sending to OpenAI GPT-5-nano (${transcriptForLLM.length} chars)`);

    const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-5-nano",
        messages: [
          { role: "system", content: promptData.content },
          { role: "user", content: userMessage },
        ],
        temperature: 0.3,
        max_tokens: 16000,
      }),
    });

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text();
      console.error("OpenAI error:", errorText);
      return new Response(
        JSON.stringify({ error: "Failed to generate summary" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const openaiData = await openaiResponse.json();
    const assistantMessage = openaiData.choices?.[0]?.message?.content;

    if (!assistantMessage) {
      return new Response(
        JSON.stringify({ error: "Empty AI response" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse JSON response
    let summaryData;
    try {
      const cleaned = assistantMessage.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      summaryData = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse:", assistantMessage.substring(0, 500));
      return new Response(
        JSON.stringify({ error: "Failed to parse AI response" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Format for display
    const formattedSummary = formatSummary(summaryData);

    return new Response(
      JSON.stringify({
        success: true,
        title: summaryData.title || metadata.title,
        summary: formattedSummary,
        transcript: transcriptResult.transcript,
        language: transcriptResult.language,
        metadata: {
          videoId,
          channel: metadata.channel,
          duration: metadata.duration,
          thumbnailUrl: metadata.thumbnailUrl,
          durationCategory,
          learningObjectivesCount: summaryData.learning_objectives?.length || 0,
          keyConceptsCount: summaryData.key_concepts?.length || 0,
        },
        structuredData: summaryData,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function formatSummary(data: any): string {
  const sections: string[] = [];

  if (data.overview) {
    sections.push(`## 📚 Overview\n\n${data.overview}`);
  }

  if (data.learning_objectives?.length) {
    const objectives = data.learning_objectives.map((o: string, i: number) => `${i + 1}. ${o}`).join("\n");
    sections.push(`## 🎯 Learning Objectives\n\n${objectives}`);
  }

  if (data.key_concepts?.length) {
    const concepts = data.key_concepts.map((c: any) => {
      const details = c.key_details?.length ? `\n   - ${c.key_details.join("\n   - ")}` : "";
      return `### ${c.name}\n\n**Definition:** ${c.definition}\n\n**Why it matters:** ${c.why_it_matters}${details ? `\n\n**Key details:**${details}` : ""}`;
    }).join("\n\n");
    sections.push(`## 📖 Key Concepts\n\n${concepts}`);
  }

  if (data.concept_relationships) {
    sections.push(`## 🔗 How Concepts Connect\n\n${data.concept_relationships}`);
  }

  if (data.practical_applications?.length) {
    const apps = data.practical_applications.map((a: any) =>
      `- **${a.application}**${a.example ? ` (Example: ${a.example})` : ""}`
    ).join("\n");
    sections.push(`## 💡 Practical Applications\n\n${apps}`);
  }

  if (data.common_mistakes?.length) {
    const mistakes = data.common_mistakes.map((m: any) =>
      `- ❌ **${m.mistake}**\n  ✅ ${m.correction}`
    ).join("\n\n");
    sections.push(`## ⚠️ Common Mistakes\n\n${mistakes}`);
  }

  return sections.join("\n\n---\n\n");
}
