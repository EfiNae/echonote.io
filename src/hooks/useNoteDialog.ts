
import { useState } from 'react';
import { Note } from '@/types/notes';
import { isRTL } from '@/utils/textFormatting';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { updateNote } from '@/services/noteService';
import { useQueryClient } from '@tanstack/react-query';

export function useNoteDialog() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { playAudio } = useAudioPlayer();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const handlePlayAudio = async (audioUrl: string | undefined) => {
    if (audioUrl) {
      await playAudio(audioUrl);
    }
  };

  const handleCopyContent = (content: string | undefined) => {
    if (!content) {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "No content available to copy",
      });
      return;
    }
    
    // Copy only the summary content, not the full transcript
    const plainText = content.replace(/<[^>]*>?/gm, '');
    
    navigator.clipboard.writeText(plainText).then(() => {
      toast({
        title: "Content copied",
        description: "Note summary has been copied to clipboard",
      });
    }).catch(err => {
      console.error('Failed to copy content: ', err);
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Could not copy content to clipboard",
      });
    });
  };

  const handleShareNote = async (noteId: string) => {
    if (!noteId) {
      toast({
        variant: "destructive",
        title: "Share failed",
        description: "No note selected to share",
      });
      return;
    }
    
    try {
      // Check if a share link already exists
      const { data: existingShare, error: fetchError } = await supabase
        .from('shared_notes')
        .select('share_token')
        .eq('note_id', noteId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      let shareToken;
      
      if (existingShare) {
        shareToken = existingShare.share_token;
      } else {
        // Generate a random UUID to use as share_token
        const randomUUID = crypto.randomUUID();
        
        // Create a new share link with an explicit share_token
        const { data: newShare, error: insertError } = await supabase
          .from('shared_notes')
          .insert({ 
            note_id: noteId,
            share_token: randomUUID
          })
          .select('share_token')
          .single();

        if (insertError) throw insertError;
        
        shareToken = newShare.share_token;
      }

      // Create the shareable URL
      const shareUrl = `${window.location.origin}/shared/${shareToken}`;
      
      // Copy the URL to clipboard
      await navigator.clipboard.writeText(shareUrl);
      
      toast({
        title: "Share link created",
        description: "Share link has been copied to clipboard",
      });
    } catch (error) {
      console.error('Failed to share note:', error);
      toast({
        variant: "destructive",
        title: "Share failed",
        description: "Could not create share link",
      });
    }
  };

  const handleTitleChange = async (noteId: string, title: string) => {
    if (!noteId || !title) {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "Missing note ID or title",
      });
      return;
    }
    
    try {
      setIsSaving(true);
      console.log("Saving title for note:", noteId, title);
      await updateNote(noteId, { title });
      
      // Invalidate and refetch notes queries after successful update
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      
      toast({
        title: "Title updated",
        description: "Note title has been updated",
      });
    } catch (error) {
      console.error('Error updating title:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "Could not update note title",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleContentChange = async (noteId: string, content: string) => {
    if (!noteId || content === undefined) {
      console.error("Missing note ID or content for save");
      return;
    }
    
    try {
      setIsSaving(true);
      const contentHasRTL = isRTL(content);
      
      console.log("Saving content for note:", noteId, content.substring(0, 50) + "...");
      await updateNote(noteId, { 
        summary: content,
        is_rtl: contentHasRTL
      });
      
      // Invalidate and refetch notes queries after successful update
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      
      toast({
        title: "Content updated",
        description: "Note content has been updated",
      });
    } catch (error) {
      console.error('Error updating content:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "Could not update note content",
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleToggleExpand = () => setIsExpanded(!isExpanded);

  return {
    isExpanded,
    isSaving,
    handlePlayAudio,
    handleCopyContent,
    handleShareNote,
    handleToggleExpand,
    handleTitleChange,
    handleContentChange,
  };
}
