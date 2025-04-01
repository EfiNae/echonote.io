
-- Function to insert a note attachment safely
CREATE OR REPLACE FUNCTION public.insert_chat_attached_note(
  p_chat_id UUID,
  p_note_id UUID,
  p_user_id UUID
) RETURNS VOID AS $$
BEGIN
  INSERT INTO public.chat_attached_notes (chat_id, note_id, user_id)
  VALUES (p_chat_id, p_note_id, p_user_id)
  ON CONFLICT (chat_id, note_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to delete a note attachment safely
CREATE OR REPLACE FUNCTION public.delete_chat_attached_note(
  p_chat_id UUID,
  p_note_id UUID
) RETURNS VOID AS $$
BEGIN
  DELETE FROM public.chat_attached_notes
  WHERE chat_id = p_chat_id AND note_id = p_note_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get all attached notes for a chat
CREATE OR REPLACE FUNCTION public.get_chat_attached_notes(
  p_chat_id UUID
) RETURNS TABLE (
  note_id UUID
) AS $$
BEGIN
  RETURN QUERY
  SELECT can.note_id
  FROM public.chat_attached_notes can
  WHERE can.chat_id = p_chat_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
