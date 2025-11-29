-- =================================================================
-- Migration: Add Study Notes Support
-- Date: 2025-11-29
-- Description: Extends notes table to support YouTube video summaries
-- =================================================================

-- Add 'youtube' to note_type enum
ALTER TYPE public.note_type ADD VALUE IF NOT EXISTS 'youtube';

-- Add new columns to notes table
ALTER TABLE public.notes
ADD COLUMN IF NOT EXISTS source_url TEXT,
ADD COLUMN IF NOT EXISTS source_metadata JSONB DEFAULT '{}';

-- Add comments for documentation
COMMENT ON COLUMN notes.source_url IS 'Original source URL (e.g., YouTube video URL)';
COMMENT ON COLUMN notes.source_metadata IS 'Metadata from source: {videoId, channel, duration, thumbnailUrl, learningObjectivesCount, keyConceptsCount}';

-- Create index for source_url lookups (prevent duplicate video processing)
CREATE INDEX IF NOT EXISTS idx_notes_source_url ON notes(source_url) WHERE source_url IS NOT NULL;
