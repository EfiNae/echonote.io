
-- This migration creates the missing function for retrieving chat attached notes
CREATE OR REPLACE FUNCTION public.get_chat_attached_notes(p_chat_id UUID)
RETURNS TABLE (
  chat_id UUID,
  note_id UUID,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    chat_attached_notes.chat_id,
    chat_attached_notes.note_id,
    chat_attached_notes.user_id,
    chat_attached_notes.created_at
  FROM 
    chat_attached_notes
  WHERE 
    chat_attached_notes.chat_id = p_chat_id;
END;
$$;

-- Ensure we have the insert function as well
CREATE OR REPLACE FUNCTION public.insert_chat_attached_note(
  p_chat_id UUID,
  p_note_id UUID,
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO chat_attached_notes (chat_id, note_id, user_id)
  VALUES (p_chat_id, p_note_id, p_user_id)
  ON CONFLICT (chat_id, note_id) DO NOTHING;
END;
$$;

-- Ensure we have the delete function as well
CREATE OR REPLACE FUNCTION public.delete_chat_attached_note(
  p_chat_id UUID,
  p_note_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM chat_attached_notes
  WHERE chat_id = p_chat_id AND note_id = p_note_id;
END;
$$;
