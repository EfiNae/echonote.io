
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useState } from 'react';
import { useNoteDialog } from '@/hooks/useNoteDialog';
import NoteDialogHeader from './notes/dialog/NoteDialogHeader';
import NoteDialogContent from './notes/dialog/NoteDialogContent';
import NoteDialogTranscript from './notes/dialog/NoteDialogTranscript';
import NoteDialogLoading from './notes/dialog/NoteDialogLoading';
import NoteDialogNotFound from './notes/dialog/NoteDialogNotFound';
import { useNoteData } from '@/hooks/useNoteData';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface NoteDialogProps {
  noteId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NoteDialog = ({ noteId, open, onOpenChange }: NoteDialogProps) => {
  const [showTranscript, setShowTranscript] = useState(false);
  const { note, loading, setNote } = useNoteData(noteId, open);
  const { toast } = useToast();
  
  const { 
    isExpanded,
    handlePlayAudio,
    handleCopyContent,
    handleShareNote,
    handleToggleExpand,
    handleTitleChange,
    handleContentChange 
  } = useNoteDialog();

  // Handle dialog close
  const handleClose = () => {
    onOpenChange(false);
  };
  
  // Handle note deletion
  const handleDeleteNote = async () => {
    if (!note) return;
    
    try {
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', note.id);
        
      if (error) throw error;
      
      toast({
        title: "Note deleted",
        description: "Note has been deleted successfully",
      });
      
      handleClose();
    } catch (error) {
      console.error('Error deleting note:', error);
      toast({
        variant: "destructive",
        title: "Delete failed",
        description: "Failed to delete note",
      });
    }
  };
  
  // Handle note pin toggle
  const handlePinNote = async () => {
    if (!note) return;
    
    try {
      const { error } = await supabase
        .from('notes')
        .update({ pinned: !note.pinned })
        .eq('id', note.id);
        
      if (error) throw error;
      
      setNote({ ...note, pinned: !note.pinned });
      
      toast({
        title: note.pinned ? "Note unpinned" : "Note pinned",
        description: note.pinned ? "Note has been unpinned" : "Note has been pinned",
      });
    } catch (error) {
      console.error('Error toggling pin status:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "Failed to update pin status",
      });
    }
  };

  // Content-specific handlers
  const onPlayAudio = () => {
    if (note?.audio_url) {
      handlePlayAudio(note.audio_url);
    }
  };
  
  const onCopyContent = () => {
    if (note?.summary) {
      handleCopyContent(note.summary);
    }
  };
  
  const onShareNote = () => {
    if (note?.id) {
      handleShareNote(note.id);
    }
  };
  
  const onTitleChange = (newTitle: string) => {
    if (note?.id) {
      handleTitleChange(note.id, newTitle);
      setNote({ ...note, title: newTitle });
    }
  };
  
  const onContentChange = (newContent: string) => {
    if (note?.id) {
      handleContentChange(note.id, newContent);
      setNote({ ...note, summary: newContent });
    }
  };

  // Determine if the content is RTL
  const isRTL = note?.is_rtl || false;
  const langAttribute = isRTL ? 'he' : note?.language || 'en';
  
  // Dialog size based on expanded state
  const dialogSize = isExpanded 
    ? 'max-w-[95vw] w-[95vw] h-[95vh]' 
    : 'max-w-4xl';

  return (
    <Dialog 
      open={open} 
      onOpenChange={onOpenChange}
    >
      <DialogContent 
        className={`${dialogSize} h-[90vh] p-0 flex flex-col overflow-hidden`}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {loading ? (
          <NoteDialogLoading />
        ) : note ? (
          <>
            <NoteDialogHeader 
              title={note.title}
              isRTL={isRTL}
              isExpanded={isExpanded}
              onPin={handlePinNote}
              onDelete={handleDeleteNote}
              onToggleExpand={handleToggleExpand}
              onClose={handleClose}
              onCopy={onCopyContent}
              onShare={onShareNote}
              onTitleChange={onTitleChange}
            />
            
            <NoteDialogContent
              note={note}
              isRTL={isRTL}
              langAttribute={langAttribute}
              onPlayAudio={onPlayAudio}
              onContentChange={onContentChange}
            />
            
            <NoteDialogTranscript
              content={note.content}
              isRTL={isRTL}
              showTranscript={showTranscript}
              setShowTranscript={setShowTranscript}
            />
          </>
        ) : (
          <NoteDialogNotFound />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NoteDialog;
