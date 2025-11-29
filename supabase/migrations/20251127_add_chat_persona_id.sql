-- Add persona_id column to brainstorming_chats table
-- This allows persisting the selected AI persona for each chat

ALTER TABLE brainstorming_chats
ADD COLUMN IF NOT EXISTS persona_id TEXT DEFAULT 'general';

-- Add comment explaining the field
COMMENT ON COLUMN brainstorming_chats.persona_id IS 'The AI persona ID selected for this chat. Defaults to general.';
