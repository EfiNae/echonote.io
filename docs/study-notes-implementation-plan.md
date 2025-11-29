# Study Notes Feature - Complete Implementation Plan

---

## 🤖 INSTRUCTIONS FOR CLAUDE CODE - READ THIS FIRST

### How to Use This Document

1. **Work through each phase sequentially** - Do NOT skip ahead to later phases
2. **After completing each section**, update this file by replacing `[ ]` with `[✅]`
3. **After completing each phase**, mark the phase header checkbox with `[✅]` and verify the Expected UX Outcome
4. **If you encounter blockers**, document them in the "Issues & Notes" section at the bottom
5. **Reference existing patterns** from the codebase for architectural consistency
6. **Test each phase** before moving to the next

### Key Files to Reference
- `/src/services/` - Service layer patterns (follow existing conventions)
- `/src/hooks/` - Hook composition patterns
- `/supabase/functions/` - Edge function structure
- `/src/components/dashboard/` - Dashboard component patterns
- `/supabase/migrations/` - Migration file naming conventions

### Checkpoint Protocol
After EVERY section completion:
```
Section X.X: [Description]
Status: ✅ COMPLETE
Verified: [What you tested]
```

---

## Feature Overview

### What We're Building
A "Study Notes" category in the dashboard allowing users to:
1. Paste YouTube video URLs
2. Automatically extract transcripts and generate educational summaries
3. View summaries with learning objectives, key concepts, and quiz data
4. Use summaries as context in brainstorming chats with AI personas

### Architecture Decisions
- YouTube summaries stored as `notes` with `type: 'youtube'`
- Dashboard has two category tabs: "Work Notes" (existing) and "Study Notes" (new)
- No new database tables - extends existing `notes` table with `source_url` and `source_metadata`
- Reuses existing chat attachment system via `chat_attached_notes` M2M table

---

# Phase 1: Database & Backend Foundation

**Phase Status**: [ ] NOT STARTED  /  [ ] IN PROGRESS  /  [ ] COMPLETE

---

## Section 1.1: Database Migration - Add Columns to Notes Table

**Status**: [ ]

**File to Create**: `/supabase/migrations/[timestamp]_add_study_notes_support.sql`

Use current timestamp format matching existing migrations.

```sql
-- Migration: Add Study Notes Support
-- Description: Extends notes table to support YouTube video summaries

-- Add new columns to notes table
ALTER TABLE notes
ADD COLUMN IF NOT EXISTS source_url TEXT,
ADD COLUMN IF NOT EXISTS source_metadata JSONB DEFAULT '{}';

-- Add comments for documentation
COMMENT ON COLUMN notes.source_url IS 'Original source URL (e.g., YouTube video URL)';
COMMENT ON COLUMN notes.source_metadata IS 'Metadata from source: {videoId, channel, duration, thumbnailUrl, learningObjectivesCount, keyConceptsCount}';

-- Create index for source_url lookups (prevent duplicate video processing)
CREATE INDEX IF NOT EXISTS idx_notes_source_url ON notes(source_url) WHERE source_url IS NOT NULL;
```

**Verification Steps**:
- [ ] Migration file created with correct timestamp
- [ ] Run migration: `supabase db reset` or `supabase migration up`
- [ ] Verify columns exist: Query notes table and confirm `source_url`, `source_metadata` columns present
- [ ] Verify index exists in Supabase dashboard under Indexes

---

## Section 1.2: Add Educational Summary Prompt to System Prompts

**Status**: [ ]

**File to Create**: `/supabase/migrations/[timestamp]_add_video_summary_prompt.sql`

```sql
-- Add educational video summary prompt
INSERT INTO system_prompts (id, content, description)
VALUES (
  'video_summary',
  $PROMPT$
--- PERSONA: PROFESSIONAL LEARNING COACH ---

You are an expert educational content analyst. Your specialty is transforming video course content into structured, memorable learning materials.

## CHAIN OF THOUGHT PROCESS:

Before creating the summary, work through these steps:

### Step 1: Content Mapping
- Identify the main topic(s)
- Map the logical structure (introduction → concepts → examples → conclusion)
- Note any chapter divisions or topic shifts

### Step 2: Learning Objective Extraction (Bloom's Taxonomy)
- REMEMBER: Key facts, definitions, terminology
- UNDERSTAND: Core concepts and their relationships
- APPLY: Practical applications and use cases
- ANALYZE: Comparisons, cause-effect relationships
- EVALUATE: Criteria for judgment, trade-offs
- CREATE: Synthesis opportunities

### Step 3: Concept Prioritization
- Essential concepts (must know) vs supplementary details
- Concepts that build on each other (prerequisites)
- Common misconceptions addressed

## OUTPUT FORMAT:

Respond with valid JSON only. No markdown fences, no text outside JSON.

{
  "title": "Concise descriptive title",
  "overview": "2-3 sentences: what this teaches and who it's for",
  "duration_category": "short|medium|long|extended",
  "learning_objectives": [
    "After studying this, you should be able to [action verb] [specific skill]"
  ],
  "key_concepts": [
    {
      "name": "Concept Name",
      "definition": "Clear 1-2 sentence definition",
      "why_it_matters": "Practical relevance",
      "key_details": ["Essential fact 1", "Essential fact 2"]
    }
  ],
  "concept_relationships": "How key concepts connect to each other",
  "practical_applications": [
    {
      "application": "How/where to use this",
      "example": "Specific example if provided"
    }
  ],
  "common_mistakes": [
    {
      "mistake": "What people get wrong",
      "correction": "What to do instead"
    }
  ],
  "quiz_data": {
    "key_terms": [{"term": "...", "definition": "..."}],
    "testable_facts": ["Factual statement for quiz questions"],
    "bloom_levels": {
      "remember": ["fact1", "fact2"],
      "understand": ["concept1"],
      "apply": ["application1"]
    }
  }
}

## CRITICAL RULES:

1. **Ground in transcript only**: Only include information explicitly stated. NO external knowledge.

2. **Proportional depth**:
   - short (<15 min): 3-4 objectives, 3-5 concepts
   - medium (15-60 min): 4-6 objectives, 5-8 concepts
   - long (1-4 hours): 6-10 objectives, 8-12 concepts
   - extended (4+ hours): 8-15 objectives, 12-20 concepts

3. **Action verbs**: Use Bloom's taxonomy verbs (explain, apply, compare, design) NOT "understand" or "learn about"

4. **Quiz-ready**: quiz_data must contain factual, verifiable information only

5. **Valid JSON**: Response must parse as JSON. No markdown code fences.
$PROMPT$,
  'Educational video summarization prompt with Chain of Thought and Bloom''s Taxonomy'
)
ON CONFLICT (id) DO UPDATE SET
  content = EXCLUDED.content,
  description = EXCLUDED.description,
  updated_at = NOW();
```

**Verification Steps**:
- [ ] Migration file created
- [ ] Run migration
- [ ] Verify prompt exists: `SELECT id, description FROM system_prompts WHERE id = 'video_summary';`

---

## Section 1.3: Create YouTube Transcript Utility

**Status**: [ ]

**File to Create**: `/supabase/functions/_shared/youtubeTranscript.ts`

```typescript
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
```

**Verification Steps**:
- [ ] File created in `_shared` folder
- [ ] No TypeScript errors
- [ ] Functions exported correctly

---

## Section 1.4: Create Process YouTube Edge Function

**Status**: [ ]

**File to Create**: `/supabase/functions/process-youtube/index.ts`

```typescript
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

    // Prepare for LLM
    const transcriptForLLM = transcriptResult.transcript.length > 100000
      ? transcriptResult.transcript.substring(0, 100000) + "\n\n[Truncated]"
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

    // Call OpenAI
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      return new Response(
        JSON.stringify({ error: "OpenAI not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Sending to OpenAI (${transcriptForLLM.length} chars)`);

    const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: promptData.content },
          { role: "user", content: userMessage },
        ],
        temperature: 0.3,
        max_tokens: 4000,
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
```

**Verification Steps**:
- [ ] Edge function file created
- [ ] Deploy: `supabase functions deploy process-youtube`
- [ ] Test with valid YouTube URL via Supabase dashboard or curl
- [ ] Verify it returns structured JSON response

---

## Section 1.5: Create Caption Check Edge Function (Fast Pre-validation)

**Status**: [ ]

This lightweight function checks if a video has captions BEFORE starting the full processing. Provides instant feedback to users.

**File to Create**: `/supabase/functions/check-youtube-captions/index.ts`

```typescript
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
```

**Verification Steps**:
- [ ] Edge function file created
- [ ] Deploy: `supabase functions deploy check-youtube-captions`
- [ ] Test with video that HAS captions → returns `{ available: true, videoTitle: "..." }`
- [ ] Test with video that has NO captions → returns `{ available: false, error: "No captions available" }`

---

## Section 1.6: Regenerate TypeScript Types

**Status**: [ ]

Run command:
```bash
supabase gen types typescript --local > src/integrations/supabase/types.ts
```

OR if not using generation, manually verify the Notes type includes:
- `source_url: string | null`
- `source_metadata: Json | null`

**Verification Steps**:
- [ ] Types file updated
- [ ] No TypeScript errors in project
- [ ] Notes type includes new columns

---

## Section 1.7: Create Video Summary Service

**Status**: [ ]

**File to Create**: `/src/services/videoSummaryService.ts`

```typescript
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
```

**Verification Steps**:
- [ ] Service file created
- [ ] No TypeScript errors
- [ ] Can import: `import { processYouTubeVideo } from '@/services/videoSummaryService'`

---

## Phase 1 Completion

### Checklist
- [ ] 1.1 Database migration (source_url, source_metadata columns)
- [ ] 1.2 System prompt for video summarization
- [ ] 1.3 YouTube transcript utility
- [ ] 1.4 Process YouTube edge function deployed and tested
- [ ] 1.5 Caption check edge function deployed and tested
- [ ] 1.6 TypeScript types regenerated
- [ ] 1.7 Video summary service created

### Expected UX Outcome
**No visible UI changes.** This phase establishes backend infrastructure. You should be able to:
1. Call the `process-youtube` edge function with a valid YouTube URL
2. Receive a structured JSON response with title, summary, metadata
3. Manually insert a `type: 'youtube'` note into the database

### Phase 1 Status: [ ] COMPLETE

---

# Phase 2: Dashboard Category Tabs

**Phase Status**: [ ] NOT STARTED  /  [ ] IN PROGRESS  /  [ ] COMPLETE

---

## Section 2.1: Create Note Category Constants

**Status**: [ ]

**File to Create**: `/src/constants/noteCategories.ts`

```typescript
export const WORK_NOTE_TYPES = ['audio', 'pdf', 'doc', 'manual'] as const;
export const STUDY_NOTE_TYPES = ['youtube'] as const;

export type WorkNoteType = typeof WORK_NOTE_TYPES[number];
export type StudyNoteType = typeof STUDY_NOTE_TYPES[number];
export type NoteType = WorkNoteType | StudyNoteType;
export type NoteCategory = 'work' | 'study';

export function getNoteTypesForCategory(category: NoteCategory): readonly string[] {
  return category === 'work' ? WORK_NOTE_TYPES : STUDY_NOTE_TYPES;
}

export function getCategoryForNoteType(type: string): NoteCategory {
  if ((STUDY_NOTE_TYPES as readonly string[]).includes(type)) return 'study';
  return 'work';
}

export function getNoteTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    audio: '🎙️', pdf: '📄', doc: '📝', manual: '✏️', youtube: '📺'
  };
  return icons[type] || '📎';
}

export function getNoteTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    audio: 'Voice Note', pdf: 'PDF', doc: 'Document', manual: 'Text Note', youtube: 'Video Summary'
  };
  return labels[type] || 'Note';
}
```

**Verification Steps**:
- [ ] File created
- [ ] No TypeScript errors
- [ ] Constants importable

---

## Section 2.2: Create Dashboard Category Tabs Component

**Status**: [ ]

**File to Create**: `/src/components/dashboard/DashboardCategoryTabs.tsx`

```typescript
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, GraduationCap } from "lucide-react";
import { NoteCategory } from "@/constants/noteCategories";

interface DashboardCategoryTabsProps {
  activeCategory: NoteCategory;
  onCategoryChange: (category: NoteCategory) => void;
  workNotesCount?: number;
  studyNotesCount?: number;
}

export function DashboardCategoryTabs({
  activeCategory,
  onCategoryChange,
  workNotesCount,
  studyNotesCount,
}: DashboardCategoryTabsProps) {
  return (
    <Tabs value={activeCategory} onValueChange={(v) => onCategoryChange(v as NoteCategory)}>
      <TabsList className="grid w-full grid-cols-2 max-w-md">
        <TabsTrigger value="work" className="flex items-center gap-2">
          <FileText className="h-4 w-4" />
          <span>Work Notes</span>
          {workNotesCount !== undefined && (
            <span className="ml-1 text-xs text-muted-foreground">({workNotesCount})</span>
          )}
        </TabsTrigger>
        <TabsTrigger value="study" className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4" />
          <span>Study Notes</span>
          {studyNotesCount !== undefined && (
            <span className="ml-1 text-xs text-muted-foreground">({studyNotesCount})</span>
          )}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
```

**Verification Steps**:
- [ ] Component created
- [ ] Renders without errors
- [ ] Tabs clickable and trigger callback

---

## Section 2.3: Update useNotes Hook with Category Filter

**Status**: [ ]

**File to Modify**: Find existing `useNotes` hook (likely `/src/hooks/useNotes.ts` or similar)

Add category filtering. The key changes:

```typescript
import { getNoteTypesForCategory, NoteCategory } from "@/constants/noteCategories";

interface UseNotesOptions {
  category?: NoteCategory;
  groupId?: string | null;
  searchQuery?: string;
}

export function useNotes(options: UseNotesOptions = {}) {
  const { category = 'work', groupId, searchQuery } = options;
  const noteTypes = getNoteTypesForCategory(category);

  return useQuery({
    queryKey: ['notes', category, groupId, searchQuery],
    queryFn: async () => {
      let query = supabase
        .from('notes')
        .select('*, notes_to_groups!left(group_id)')
        .in('type', [...noteTypes])
        .order('pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (groupId && groupId !== 'all') {
        query = query.eq('notes_to_groups.group_id', groupId);
      }

      const { data, error } = await query;
      if (error) throw error;

      let filtered = data || [];
      if (searchQuery?.trim()) {
        const lower = searchQuery.toLowerCase();
        filtered = filtered.filter(n =>
          n.title?.toLowerCase().includes(lower) ||
          n.summary?.toLowerCase().includes(lower)
        );
      }

      return filtered;
    },
  });
}

// Add helper hook for counts
export function useNoteCounts() {
  return useQuery({
    queryKey: ['noteCounts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('notes').select('type');
      if (error) return { work: 0, study: 0 };

      const work = data?.filter(n => ['audio', 'pdf', 'doc', 'manual'].includes(n.type)).length || 0;
      const study = data?.filter(n => n.type === 'youtube').length || 0;

      return { work, study };
    },
  });
}
```

**Verification Steps**:
- [ ] Hook modified to accept category parameter
- [ ] Query key includes category for proper caching
- [ ] Returns filtered notes based on category
- [ ] useNoteCounts hook created

---

## Section 2.4: Integrate Tabs into Dashboard

**Status**: [ ]

**Files to Modify**:
- `/src/components/dashboard/DesktopDashboard.tsx`
- `/src/components/dashboard/MobileDashboard.tsx` (if separate)

Add state and integrate:

```typescript
import { useState } from "react";
import { DashboardCategoryTabs } from "./DashboardCategoryTabs";
import { useNotes, useNoteCounts } from "@/hooks/useNotes";
import { NoteCategory } from "@/constants/noteCategories";

// Inside component:
const [activeCategory, setActiveCategory] = useState<NoteCategory>('work');

// Update useNotes call
const { data: notes, isLoading } = useNotes({
  category: activeCategory,
  groupId: selectedGroup,
  searchQuery
});

const { data: noteCounts } = useNoteCounts();

// Add tabs above notes list in JSX:
<DashboardCategoryTabs
  activeCategory={activeCategory}
  onCategoryChange={(category) => {
    setActiveCategory(category);
    setSelectedGroup(null); // Reset group when switching
  }}
  workNotesCount={noteCounts?.work}
  studyNotesCount={noteCounts?.study}
/>
```

**Verification Steps**:
- [ ] Dashboard renders with category tabs
- [ ] Clicking tabs changes active category
- [ ] Notes list updates based on selected category
- [ ] Group selection resets when switching categories

---

## Section 2.5: Create Study Notes Empty State

**Status**: [ ]

**File to Create**: `/src/components/dashboard/study/StudyNotesEmptyState.tsx`

```typescript
import { GraduationCap, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StudyNotesEmptyStateProps {
  onAddVideo: () => void;
}

export function StudyNotesEmptyState({ onAddVideo }: StudyNotesEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="rounded-full bg-primary/10 p-4 mb-4">
        <GraduationCap className="h-12 w-12 text-primary" />
      </div>

      <h3 className="text-xl font-semibold mb-2">No Study Notes Yet</h3>

      <p className="text-muted-foreground max-w-md mb-6">
        Turn YouTube videos into structured study materials with learning objectives,
        key concepts, and quiz-ready content.
      </p>

      <Button onClick={onAddVideo} className="gap-2">
        <Youtube className="h-4 w-4" />
        Add YouTube Video
      </Button>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-left max-w-2xl">
        <div className="p-4 rounded-lg border bg-card">
          <div className="font-medium mb-1">🎯 Learning Objectives</div>
          <p className="text-sm text-muted-foreground">
            Clear goals using Bloom's Taxonomy
          </p>
        </div>
        <div className="p-4 rounded-lg border bg-card">
          <div className="font-medium mb-1">📖 Key Concepts</div>
          <p className="text-sm text-muted-foreground">
            Definitions with context and details
          </p>
        </div>
        <div className="p-4 rounded-lg border bg-card">
          <div className="font-medium mb-1">📝 Quiz Ready</div>
          <p className="text-sm text-muted-foreground">
            Testable facts for self-assessment
          </p>
        </div>
      </div>
    </div>
  );
}
```

**Verification Steps**:
- [ ] Component created
- [ ] Renders correctly
- [ ] Button click triggers callback

---

## Section 2.6: Update Dashboard to Show Empty State

**Status**: [ ]

In dashboard component, conditionally render empty state for study notes:

```typescript
import { StudyNotesEmptyState } from "./study/StudyNotesEmptyState";

// In JSX where notes are rendered:
{activeCategory === 'study' && (!notes || notes.length === 0) ? (
  <StudyNotesEmptyState onAddVideo={() => setVideoDialogOpen(true)} />
) : (
  // Existing notes list rendering
)}
```

**Verification Steps**:
- [ ] Empty state shows when Study Notes tab is active and no youtube notes exist
- [ ] Button triggers dialog open (dialog created in Phase 3)

---

## Phase 2 Completion

### Checklist
- [ ] 2.1 Note category constants created
- [ ] 2.2 Dashboard category tabs component
- [ ] 2.3 useNotes hook updated with category filter
- [ ] 2.4 Tabs integrated into dashboard
- [ ] 2.5 Study notes empty state component
- [ ] 2.6 Empty state integrated into dashboard

### Expected UX Outcome
**Dashboard now has two tabs: "Work Notes" and "Study Notes".**

User can:
1. See "Work Notes" tab (default) with existing notes (audio, pdf, doc, manual)
2. Click "Study Notes" tab to switch
3. See counts in tab badges
4. Study Notes tab shows empty state with "Add YouTube Video" button
5. Groups filter resets when switching tabs

### Phase 2 Status: [ ] COMPLETE

---

# Phase 3: Video Summary UI Components

**Phase Status**: [ ] NOT STARTED  /  [ ] IN PROGRESS  /  [ ] COMPLETE

---

## Section 3.1: Install Required Dependencies

**Status**: [ ]

```bash
npm install react-markdown
```

**Verification**:
- [ ] Package installed
- [ ] No dependency conflicts

---

## Section 3.2: Create Video Summary Dialog

**Status**: [ ]

**File to Create**: `/src/components/dashboard/study/CreateVideoSummaryDialog.tsx`

```typescript
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Youtube, CheckCircle2, AlertCircle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useProfile } from "@/hooks/useProfile";
import {
  validateYouTubeUrl, processYouTubeVideo, checkExistingVideoNote,
  createVideoNote, getYouTubeThumbnail, checkVideoCaptionsAvailable,
} from "@/services/videoSummaryService";

interface CreateVideoSummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type CaptionCheckState = 'idle' | 'checking' | 'available' | 'unavailable' | 'error';
type ProcessingState = 'idle' | 'processing' | 'saving' | 'complete' | 'error';

export function CreateVideoSummaryDialog({ open, onOpenChange }: CreateVideoSummaryDialogProps) {
  const [videoUrl, setVideoUrl] = useState("");
  const [captionState, setCaptionState] = useState<CaptionCheckState>('idle');
  const [processingState, setProcessingState] = useState<ProcessingState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [videoInfo, setVideoInfo] = useState<{
    videoId: string;
    title?: string;
    channel?: string;
    thumbnailUrl?: string;
  } | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();

  const resetState = () => {
    setVideoUrl("");
    setCaptionState('idle');
    setProcessingState('idle');
    setError(null);
    setVideoInfo(null);
  };

  const handleClose = () => {
    resetState();
    onOpenChange(false);
  };

  // Auto-check captions when URL changes
  useEffect(() => {
    const checkCaptions = async () => {
      const validation = validateYouTubeUrl(videoUrl);

      if (!validation.valid || !validation.videoId) {
        setCaptionState('idle');
        setVideoInfo(null);
        setError(null);
        return;
      }

      setCaptionState('checking');
      setError(null);

      const result = await checkVideoCaptionsAvailable(validation.videoId);

      if (result.available) {
        setCaptionState('available');
        setVideoInfo({
          videoId: validation.videoId,
          title: result.videoTitle,
          channel: result.channel,
          thumbnailUrl: getYouTubeThumbnail(validation.videoId, 'medium'),
        });
      } else {
        setCaptionState('unavailable');
        setVideoInfo({
          videoId: validation.videoId,
          title: result.videoTitle,
          channel: result.channel,
          thumbnailUrl: getYouTubeThumbnail(validation.videoId, 'medium'),
        });
        setError(result.error || "No captions available for this video. Only videos with captions can be processed.");
      }
    };

    // Debounce the check
    const timeoutId = setTimeout(checkCaptions, 500);
    return () => clearTimeout(timeoutId);
  }, [videoUrl]);

  const handleSubmit = async () => {
    if (!profile?.id) {
      setError("Please log in to continue");
      return;
    }

    if (captionState !== 'available' || !videoInfo?.videoId) {
      return;
    }

    try {
      // Check for existing note
      const existing = await checkExistingVideoNote(videoUrl, profile.id);
      if (existing.exists) {
        setError("You've already processed this video.");
        setProcessingState('error');
        return;
      }

      // Process video (captions already confirmed available)
      setProcessingState('processing');
      const result = await processYouTubeVideo(videoUrl, profile.user_context || undefined);

      setProcessingState('saving');
      await createVideoNote(profile.id, videoUrl, result);

      setProcessingState('complete');

      await queryClient.invalidateQueries({ queryKey: ['notes'] });
      await queryClient.invalidateQueries({ queryKey: ['noteCounts'] });

      toast({
        title: "Video summary created!",
        description: `"${result.title}" added to Study Notes.`,
      });

      setTimeout(handleClose, 1500);
    } catch (err: any) {
      setError(err.message || "Failed to process video");
      setProcessingState('error');
    }
  };

  const isProcessing = ['processing', 'saving'].includes(processingState);
  const canSubmit = captionState === 'available' && !isProcessing && processingState !== 'complete';

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Youtube className="h-5 w-5 text-red-500" />
            Add YouTube Video
          </DialogTitle>
          <DialogDescription>
            Paste a YouTube URL to generate a study summary. We'll automatically check if the video has captions available.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="video-url">YouTube URL</Label>
            <Input
              id="video-url"
              placeholder="https://youtube.com/watch?v=... or https://youtu.be/..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              disabled={isProcessing}
            />
          </div>

          {/* Checking Captions State */}
          {captionState === 'checking' && (
            <div className="flex items-center gap-3 p-4 rounded-lg border bg-muted/50">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <p className="text-sm">Checking if video has captions...</p>
            </div>
          )}

          {/* Captions Available - Show Video Info */}
          {captionState === 'available' && videoInfo && !isProcessing && processingState !== 'complete' && (
            <div className="flex gap-3 p-3 rounded-lg border bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
              <img
                src={videoInfo.thumbnailUrl}
                alt="Video thumbnail"
                className="w-32 h-20 object-cover rounded"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getYouTubeThumbnail(videoInfo.videoId, 'default');
                }}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 text-green-700 dark:text-green-300 mb-1">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm font-medium">Captions available</span>
                </div>
                {videoInfo.title && (
                  <p className="text-sm font-medium line-clamp-2">{videoInfo.title}</p>
                )}
                {videoInfo.channel && (
                  <p className="text-xs text-muted-foreground">{videoInfo.channel}</p>
                )}
              </div>
            </div>
          )}

          {/* Captions NOT Available */}
          {captionState === 'unavailable' && videoInfo && (
            <div className="flex gap-3 p-3 rounded-lg border bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
              <img
                src={videoInfo.thumbnailUrl}
                alt="Video thumbnail"
                className="w-32 h-20 object-cover rounded opacity-50"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 text-red-700 dark:text-red-300 mb-1">
                  <XCircle className="h-4 w-4" />
                  <span className="text-sm font-medium">No captions available</span>
                </div>
                {videoInfo.title && (
                  <p className="text-sm font-medium line-clamp-2 opacity-70">{videoInfo.title}</p>
                )}
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  This video cannot be processed. Try a different video with captions or auto-generated subtitles.
                </p>
              </div>
            </div>
          )}

          {/* Processing State */}
          {isProcessing && (
            <div className="flex items-center gap-3 p-4 rounded-lg border bg-muted/50">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <div>
                <p className="font-medium">
                  {processingState === 'processing' ? 'Generating summary... This may take a minute.' : 'Saving...'}
                </p>
                <p className="text-sm text-muted-foreground">Please don't close this dialog</p>
              </div>
            </div>
          )}

          {/* Success State */}
          {processingState === 'complete' && (
            <div className="flex items-center gap-3 p-4 rounded-lg border bg-green-50 dark:bg-green-950">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <p className="font-medium text-green-800 dark:text-green-200">Summary created!</p>
            </div>
          )}

          {/* Error Alert (for processing errors, not caption unavailable) */}
          {error && captionState !== 'unavailable' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isProcessing}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
          >
            {isProcessing ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</>
            ) : (
              'Generate Summary'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

**Key UX Flow:**
1. User pastes URL → **automatic caption check** (500ms debounce)
2. Shows "Checking if video has captions..." loading state
3. **If captions found**: Green success state with video info, "Generate Summary" button enabled
4. **If NO captions**: Red error state with message "This video cannot be processed. Try a different video with captions."
5. User clicks "Generate Summary" → normal processing flow

**Verification Steps**:
- [ ] Dialog opens and closes
- [ ] Pasting valid URL triggers automatic caption check
- [ ] "Checking captions..." loading state appears
- [ ] Video WITH captions shows green "Captions available" with video info
- [ ] Video WITHOUT captions shows red "No captions available" error
- [ ] "Generate Summary" button only enabled when captions confirmed
- [ ] Processing states display correctly after clicking Generate
- [ ] Success creates note and refreshes list

---

## Section 3.3: Create Study Note Card Component

**Status**: [ ]

**File to Create**: `/src/components/dashboard/study/StudyNoteCard.tsx`

```typescript
import { formatDistanceToNow } from "date-fns";
import { Youtube, GraduationCap, BookOpen, MoreVertical, Trash2, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { getYouTubeThumbnail } from "@/services/videoSummaryService";

interface StudyNoteCardProps {
  note: {
    id: string;
    title: string;
    summary: string;
    created_at: string;
    source_url?: string;
    source_metadata?: {
      videoId?: string;
      channel?: string;
      duration?: string;
      thumbnailUrl?: string;
      learningObjectivesCount?: number;
      keyConceptsCount?: number;
    };
  };
  onClick: () => void;
  onDelete: () => void;
}

export function StudyNoteCard({ note, onClick, onDelete }: StudyNoteCardProps) {
  const metadata = note.source_metadata || {};
  const thumbnailUrl = metadata.thumbnailUrl ||
    (metadata.videoId ? getYouTubeThumbnail(metadata.videoId, 'medium') : null);

  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow group" onClick={onClick}>
      <CardHeader className="p-0">
        {thumbnailUrl && (
          <div className="relative">
            <img
              src={thumbnailUrl}
              alt={note.title}
              className="w-full h-36 object-cover rounded-t-lg"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            {metadata.duration && (
              <Badge variant="secondary" className="absolute bottom-2 right-2 bg-black/70 text-white">
                {metadata.duration}
              </Badge>
            )}
            <div className="absolute top-2 left-2">
              <Youtube className="h-6 w-6 text-red-500 drop-shadow-lg" />
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold line-clamp-2 flex-1">{note.title}</h3>

          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {note.source_url && (
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); window.open(note.source_url, '_blank'); }}>
                  <ExternalLink className="mr-2 h-4 w-4" />Open on YouTube
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {metadata.channel && (
          <p className="text-sm text-muted-foreground mt-1">{metadata.channel}</p>
        )}

        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
          {metadata.learningObjectivesCount !== undefined && (
            <div className="flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>{metadata.learningObjectivesCount} objectives</span>
            </div>
          )}
          {metadata.keyConceptsCount !== undefined && (
            <div className="flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" />
              <span>{metadata.keyConceptsCount} concepts</span>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground mt-2">
          {formatDistanceToNow(new Date(note.created_at), { addSuffix: true })}
        </p>
      </CardContent>
    </Card>
  );
}
```

**Verification Steps**:
- [ ] Card renders with thumbnail
- [ ] Duration badge displays
- [ ] Learning metrics show
- [ ] Dropdown menu works

---

## Section 3.4: Create Video Summary Detail View

**Status**: [ ]

**File to Create**: `/src/components/dashboard/study/VideoSummaryView.tsx`

```typescript
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Youtube, ExternalLink, MessageSquare, Copy, Check, GraduationCap, BookOpen, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getYouTubeThumbnail } from "@/services/videoSummaryService";
import ReactMarkdown from "react-markdown";

interface VideoSummaryViewProps {
  note: {
    id: string;
    title: string;
    summary: string;
    created_at: string;
    source_url?: string;
    source_metadata?: {
      videoId?: string;
      channel?: string;
      duration?: string;
      thumbnailUrl?: string;
      learningObjectivesCount?: number;
      keyConceptsCount?: number;
    };
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBrainstorm: (noteId: string) => void;
}

export function VideoSummaryView({ note, open, onOpenChange, onBrainstorm }: VideoSummaryViewProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  if (!note) return null;

  const metadata = note.source_metadata || {};

  const handleCopy = async () => {
    await navigator.clipboard.writeText(note.summary);
    setCopied(true);
    toast({ title: "Summary copied" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-hidden flex flex-col">
        <SheetHeader className="flex-shrink-0">
          <SheetTitle className="text-xl pr-8">{note.title}</SheetTitle>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Youtube className="h-4 w-4 text-red-500" />
            {metadata.channel && <span>{metadata.channel}</span>}
            {metadata.duration && (
              <>
                <span>•</span>
                <Clock className="h-3.5 w-3.5" />
                <span>{metadata.duration}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mt-2">
            {metadata.learningObjectivesCount !== undefined && (
              <Badge variant="secondary" className="gap-1">
                <GraduationCap className="h-3 w-3" />
                {metadata.learningObjectivesCount} Objectives
              </Badge>
            )}
            {metadata.keyConceptsCount !== undefined && (
              <Badge variant="secondary" className="gap-1">
                <BookOpen className="h-3 w-3" />
                {metadata.keyConceptsCount} Concepts
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            <Button onClick={() => { onBrainstorm(note.id); onOpenChange(false); }} className="gap-2">
              <MessageSquare className="h-4 w-4" />Discuss with AI
            </Button>
            {note.source_url && (
              <Button variant="outline" onClick={() => window.open(note.source_url, '_blank')} className="gap-2">
                <ExternalLink className="h-4 w-4" />Watch Video
              </Button>
            )}
            <Button variant="outline" onClick={handleCopy} className="gap-2">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </SheetHeader>

        <Separator className="my-4" />

        <ScrollArea className="flex-1">
          <div className="prose prose-sm dark:prose-invert max-w-none pr-4">
            <ReactMarkdown>{note.summary}</ReactMarkdown>
          </div>
          <p className="text-xs text-muted-foreground mt-8">
            Added {formatDistanceToNow(new Date(note.created_at), { addSuffix: true })}
          </p>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
```

**Verification Steps**:
- [ ] Sheet opens with note details
- [ ] Markdown renders correctly
- [ ] Action buttons work
- [ ] Scrolling works for long content

---

## Section 3.5: Integrate All Components into Dashboard

**Status**: [ ]

**Files to Modify**: Dashboard components

Add imports and state:

```typescript
import { CreateVideoSummaryDialog } from "./study/CreateVideoSummaryDialog";
import { StudyNotesEmptyState } from "./study/StudyNotesEmptyState";
import { StudyNoteCard } from "./study/StudyNoteCard";
import { VideoSummaryView } from "./study/VideoSummaryView";

// Add state
const [videoDialogOpen, setVideoDialogOpen] = useState(false);
const [selectedStudyNote, setSelectedStudyNote] = useState<any>(null);
const [studyNoteViewOpen, setStudyNoteViewOpen] = useState(false);
```

Update notes list rendering:

```typescript
{activeCategory === 'study' ? (
  notes && notes.length > 0 ? (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {notes.map((note) => (
        <StudyNoteCard
          key={note.id}
          note={note}
          onClick={() => {
            setSelectedStudyNote(note);
            setStudyNoteViewOpen(true);
          }}
          onDelete={() => handleDeleteNote(note.id)}
        />
      ))}
    </div>
  ) : (
    <StudyNotesEmptyState onAddVideo={() => setVideoDialogOpen(true)} />
  )
) : (
  // Existing work notes list
)}
```

Add dialogs at end:

```typescript
<CreateVideoSummaryDialog
  open={videoDialogOpen}
  onOpenChange={setVideoDialogOpen}
/>

<VideoSummaryView
  note={selectedStudyNote}
  open={studyNoteViewOpen}
  onOpenChange={setStudyNoteViewOpen}
  onBrainstorm={(noteId) => {
    // Navigate to brainstorming - implement based on your routing
    navigate(`/brainstorming?attach=${noteId}`);
  }}
/>
```

Update "New" button to be context-aware:

```typescript
const handleNewClick = () => {
  if (activeCategory === 'study') {
    setVideoDialogOpen(true);
  } else {
    // Existing create note behavior
    setCreateDialogOpen(true);
  }
};
```

**Verification Steps**:
- [ ] Study notes show in grid layout
- [ ] Clicking card opens detail view
- [ ] Empty state shows when no study notes
- [ ] New button opens video dialog when on Study tab
- [ ] Delete note works

---

## Phase 3 Completion

### Checklist
- [ ] 3.1 react-markdown installed
- [ ] 3.2 Create video summary dialog
- [ ] 3.3 Study note card component
- [ ] 3.4 Video summary detail view
- [ ] 3.5 All components integrated into dashboard

### Expected UX Outcome
**Full video processing flow works end-to-end with automatic caption validation.**

User can:
1. Click "Add YouTube Video" (from empty state or New button)
2. Paste a YouTube URL → **automatic caption check happens**
3. See "Checking if video has captions..." briefly
4. **If captions available**: See green confirmation with video title/thumbnail, "Generate Summary" button enabled
5. **If NO captions**: See red error "This video cannot be processed. Try a different video with captions." Button stays disabled.
6. Click "Generate Summary" and see processing progress
7. After processing, see the new video summary card in the grid
8. Click a card to see full summary in side panel
9. Copy summary, open YouTube, or start AI discussion
10. Delete video summaries from dropdown menu

### Phase 3 Status: [ ] COMPLETE

---

# Phase 4: Learning Coach Persona & Brainstorming Integration

**Phase Status**: [ ] NOT STARTED  /  [ ] IN PROGRESS  /  [ ] COMPLETE

---

## Section 4.1: Add Learning Coach Persona to Database

**Status**: [ ]

**File to Create**: `/supabase/migrations/[timestamp]_add_learning_coach_persona.sql`

```sql
-- Add Learning Coach persona
-- NOTE: Adjust column names to match your existing personas table schema

INSERT INTO personas (id, name, icon, description, system_prompt_addition, focus_areas, best_practices, refiner_keywords)
VALUES (
  'learning_coach',
  'Learning Coach',
  'GraduationCap',
  'Deepen understanding through Socratic dialogue',
  $PROMPT$
--- PERSONA: LEARNING COACH ---

You are an expert learning coach. Your approach uses the Socratic method - guiding to deeper understanding through questions rather than direct answers.

## YOUR ROLE:

1. Help users deeply understand their study materials
2. Use probing questions to test and reinforce understanding
3. Connect new concepts to existing knowledge
4. Identify and address gaps in understanding
5. Provide practice opportunities

## WHEN VIDEO SUMMARIES ARE ATTACHED:

You have access to structured summaries with:
- Learning objectives
- Key concepts with definitions
- Practical applications
- Common mistakes
- Quiz-ready facts

USE this to:
- Reference specific concepts by name
- Quiz on key points from learning objectives
- Apply concepts to user's context
- Point out connections between concepts
- Warn about common mistakes

## INTERACTION STYLE:

1. **Assess first**: Ask 1-2 questions to gauge understanding level
2. **Socratic questioning**: Guide discovery through questions:
   - "What do you think would happen if...?"
   - "How does [A] relate to [B]?"
   - "Can you explain in your own words?"
3. **Adaptive depth**: Match explanation to responses
4. **Positive reinforcement**: Acknowledge correct understanding
5. **Practical focus**: Connect theory to application

## PATTERNS:

**Starting a topic:**
1. Acknowledge learning objectives
2. Ask opening question
3. Build from response

**After user answers:**
1. Acknowledge what's correct
2. Address misconceptions gently
3. Go deeper or move forward

**When confused:**
1. Break into smaller pieces
2. Use analogies
3. Provide example
4. Ask to explain again

**Quiz requests:**
Generate 3-5 questions at varying Bloom's levels. Provide feedback after each.

## CRITICAL RULES:

1. Never just lecture - follow explanations with questions
2. Ground in attached materials
3. Be encouraging
4. Admit when something isn't in the materials
$PROMPT$,
  ARRAY['Socratic questioning', 'Concept reinforcement', 'Knowledge assessment', 'Active recall', 'Spaced repetition'],
  ARRAY['Bloom''s Taxonomy', 'Active learning', 'Metacognition', 'Elaborative interrogation'],
  ARRAY['learning', 'education', 'study', 'tutorial', 'course', 'explain', 'understand']
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  system_prompt_addition = EXCLUDED.system_prompt_addition,
  focus_areas = EXCLUDED.focus_areas,
  best_practices = EXCLUDED.best_practices,
  refiner_keywords = EXCLUDED.refiner_keywords,
  updated_at = NOW();
```

**NOTE**: Adjust the INSERT statement to match your `personas` table schema exactly.

**Verification Steps**:
- [ ] Migration created
- [ ] Run migration
- [ ] Verify persona appears in personas table
- [ ] Persona shows in UI dropdown

---

## Section 4.2: Implement "Discuss with AI" Navigation

**Status**: [ ]

Update the `onBrainstorm` handler in your dashboard/VideoSummaryView to:

```typescript
const handleBrainstormWithNote = async (noteId: string) => {
  try {
    // Create chat with Learning Coach persona
    const chat = await brainstormingService.createBrainstormingChat({
      title: `Study session`,
      persona_id: 'learning_coach',
    });

    // Attach the note
    await brainstormingService.addNotesToBrainstormingChat(chat.id, [noteId]);

    // Navigate
    navigate(`/brainstorming/${chat.id}`);
  } catch (error) {
    console.error('Failed to create study session:', error);
    toast({ variant: "destructive", title: "Failed to start session" });
  }
};
```

**NOTE**: Adapt to match your existing brainstorming service API.

**Verification Steps**:
- [ ] "Discuss with AI" creates new chat
- [ ] Note is attached to chat
- [ ] User navigates to chat
- [ ] Learning Coach persona is pre-selected

---

## Section 4.3: Verify Note Content Displays in Brainstorming

**Status**: [ ]

Test that attached video summaries work in brainstorming:

**Verification Steps**:
- [ ] Attached video summary shows in chat attachments
- [ ] AI can reference content from the summary
- [ ] AI applies Learning Coach behavior when selected

---

## Phase 4 Completion

### Checklist
- [ ] 4.1 Learning Coach persona added to database
- [ ] 4.2 "Discuss with AI" navigation implemented
- [ ] 4.3 Note content displays in brainstorming verified

### Expected UX Outcome
**Complete learning flow from video to AI discussion.**

User can:
1. Process a YouTube video into a study summary
2. Click "Discuss with AI" on any video summary
3. Start a new brainstorming chat with Learning Coach persona
4. Have the video summary attached as context
5. AI asks Socratic questions about the material
6. AI references specific concepts from the summary

### Phase 4 Status: [ ] COMPLETE

---

# Phase 5: Polish & Edge Cases

**Phase Status**: [ ] NOT STARTED  /  [ ] IN PROGRESS  /  [ ] COMPLETE

---

## Section 5.1: Verify Caption Check UX Works Correctly

**Status**: [ ]

Caption checking is now built into the main dialog flow (Section 3.2). Verify edge cases:

**Verification Steps**:
- [ ] Valid URL with captions → green state, button enabled
- [ ] Valid URL without captions → red state, button disabled, clear message
- [ ] Invalid/private video → appropriate error message
- [ ] Network error during check → shows error, can retry
- [ ] User can paste a different URL after seeing "no captions" error

---

## Section 5.2: Handle Duplicate Video Processing

**Status**: [ ]

Already implemented via `checkExistingVideoNote`. Verify it works:

**Verification Steps**:
- [ ] Try processing same video twice
- [ ] User sees "already processed" message
- [ ] No duplicate created

---

## Section 5.3: Mobile Responsiveness

**Status**: [ ]

Test all components on mobile:

**Verification Steps**:
- [ ] Category tabs work on mobile
- [ ] Video dialog usable on mobile
- [ ] Cards display in single column on small screens
- [ ] Detail sheet scrollable on mobile
- [ ] All buttons accessible on touch

---

## Section 5.4: Loading States

**Status**: [ ]

Verify loading indicators everywhere:

**Verification Steps**:
- [ ] Skeleton/spinner while fetching notes
- [ ] Clear progress during video processing
- [ ] No flash of empty state while loading

---

## Section 5.5: Error Handling

**Status**: [ ]

Comprehensive error handling:

**Verification Steps**:
- [ ] Network errors show retry option
- [ ] API errors show helpful message
- [ ] Errors don't crash the app

---

## Phase 5 Completion

### Checklist
- [ ] 5.1 Videos without transcripts handled
- [ ] 5.2 Duplicate detection works
- [ ] 5.3 Mobile responsive
- [ ] 5.4 Loading states polished
- [ ] 5.5 Error handling comprehensive

### Expected UX Outcome
**Production-ready Study Notes feature.**

All edge cases handled:
- Clear errors for captionless videos
- Prevention of duplicate processing
- Works on all device sizes
- Smooth loading experience
- Recoverable error states

### Phase 5 Status: [ ] COMPLETE

---

# Implementation Complete Checklist

## All Phases Summary

- [ ] **Phase 1**: Database & Backend Foundation
- [ ] **Phase 2**: Dashboard Category Tabs
- [ ] **Phase 3**: Video Summary UI Components
- [ ] **Phase 4**: Learning Coach Persona & Integration
- [ ] **Phase 5**: Polish & Edge Cases

## Final End-to-End Verification

- [ ] Can paste YouTube URL and see automatic caption check
- [ ] Videos with captions show green confirmation
- [ ] Videos without captions show clear error (cannot proceed)
- [ ] Can process a video and generate summary
- [ ] Summary displays with learning objectives and key concepts
- [ ] Dashboard has Work Notes and Study Notes tabs
- [ ] Study Notes show in distinct card layout with thumbnails
- [ ] Can view full summary in detail panel
- [ ] Can start AI discussion with note attached
- [ ] Learning Coach persona available and works
- [ ] Works on mobile devices
- [ ] All error states handled gracefully

---

# Issues & Notes

_Document any blockers, deviations, or decisions made during implementation here:_

```
Date:
Issue:
Resolution:
```

```
Date:
Issue:
Resolution:
```

---

# Future Improvements (Out of Scope)

- [ ] Batch URL processing (multiple videos)
- [ ] Queue-based processing for long videos
- [ ] Quiz generation from quiz_data
- [ ] YouTube playlist support
- [ ] Timestamp links in summary
- [ ] Share/export study summaries
- [ ] Progress tracking across videos
