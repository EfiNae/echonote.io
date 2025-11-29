-- Migration: Add conversation_summaries table for Phase 2 optimization
-- Purpose: Store auto-generated summaries of chat conversations to reduce token usage
-- Created: 2025-01-25

-- Create conversation_summaries table
CREATE TABLE IF NOT EXISTS public.conversation_summaries (
  id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
  chat_id uuid NOT NULL,
  summary_content text NOT NULL,
  messages_summarized integer NOT NULL,  -- Number of messages covered by this summary
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  is_active boolean DEFAULT true,  -- Only latest summary is active

  CONSTRAINT conversation_summaries_chat_id_fkey
    FOREIGN KEY (chat_id)
    REFERENCES public.brainstorming_chats(id)
    ON DELETE CASCADE
);

-- Create index for fast lookup by chat_id
CREATE INDEX idx_conversation_summaries_chat_id
  ON public.conversation_summaries (chat_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.conversation_summaries ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own summaries
CREATE POLICY "Users can view their own summaries"
  ON public.conversation_summaries FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.brainstorming_chats
    WHERE brainstorming_chats.id = conversation_summaries.chat_id
      AND brainstorming_chats.user_id = auth.uid()
  ));

-- RLS Policy: Users can insert their own summaries
CREATE POLICY "Users can insert their own summaries"
  ON public.conversation_summaries FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.brainstorming_chats
    WHERE brainstorming_chats.id = conversation_summaries.chat_id
      AND brainstorming_chats.user_id = auth.uid()
  ));

-- RLS Policy: Users can update their own summaries
CREATE POLICY "Users can update their own summaries"
  ON public.conversation_summaries FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.brainstorming_chats
    WHERE brainstorming_chats.id = conversation_summaries.chat_id
      AND brainstorming_chats.user_id = auth.uid()
  ));

-- RLS Policy: Users can delete their own summaries
CREATE POLICY "Users can delete their own summaries"
  ON public.conversation_summaries FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.brainstorming_chats
    WHERE brainstorming_chats.id = conversation_summaries.chat_id
      AND brainstorming_chats.user_id = auth.uid()
  ));

-- Add comment for documentation
COMMENT ON TABLE public.conversation_summaries IS 'Stores auto-generated summaries of chat conversations for token optimization. Summaries are generated every 20 messages to reduce context sent to OpenAI while preserving conversation understanding.';
COMMENT ON COLUMN public.conversation_summaries.messages_summarized IS 'Number of messages from the chat that this summary covers. Used to determine when to generate a new summary.';
COMMENT ON COLUMN public.conversation_summaries.is_active IS 'Only the most recent summary for each chat is active. When a new summary is generated, previous summaries are marked inactive.';
