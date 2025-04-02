
-- Create chat_attached_meta_summaries table to track meta-summaries attached to chats
CREATE TABLE IF NOT EXISTS public.chat_attached_meta_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  chat_id UUID REFERENCES public.brainstorming_chats(id) ON DELETE CASCADE NOT NULL,
  meta_summary_id UUID REFERENCES public.meta_summaries(id) ON DELETE CASCADE NOT NULL,
  UNIQUE(chat_id, meta_summary_id)
);

-- Add RLS policies
ALTER TABLE public.chat_attached_meta_summaries ENABLE ROW LEVEL SECURITY;

-- Policy for selecting user's own chat attachments
CREATE POLICY "Users can view their own attached meta summaries" 
  ON public.chat_attached_meta_summaries 
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Policy for inserting chat attachments
CREATE POLICY "Users can attach meta summaries to their chats" 
  ON public.chat_attached_meta_summaries 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Policy for deleting chat attachments
CREATE POLICY "Users can detach meta summaries from their chats" 
  ON public.chat_attached_meta_summaries 
  FOR DELETE 
  USING (auth.uid() = user_id);
