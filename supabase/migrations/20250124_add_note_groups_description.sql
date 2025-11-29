-- =================================================================
-- Add description column to note_groups table
-- Date: 2025-01-24
-- Purpose: Fix mismatch between groupService.ts and database schema
-- =================================================================

-- Add description column to note_groups
ALTER TABLE public.note_groups
ADD COLUMN IF NOT EXISTS description TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.note_groups.description IS 'Optional description for the note group';
