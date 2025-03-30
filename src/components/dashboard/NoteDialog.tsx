
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { useNoteDialog } from '@/hooks/useNoteDialog';
import NoteDialogHeader from './notes/dialog/NoteDialogHeader';
import NoteDialogContent from './notes/dialog/NoteDialogContent';
import TranscriptDisplay from './notes/TranscriptDisplay';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface NoteDialogProps {
  noteId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NoteDialog = ({ noteId, open, onOpenChange }: NoteDialogProps) => {
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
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

  // Effect to fetch note data
  useEffect(() => {
    const fetchNoteData = async () => {
      if (!noteId) return;
      
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('notes')
          .select('*')
          .eq('id', noteId)
          .single();
          
        if (error) throw error;
        
        setNote(data);
      } catch (error) {
        console.error('Error fetching note:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load note details",
        });
      } finally {
        setLoading(false);
      }
    };
    
    if (open && noteId) {
      fetchNoteData();
      setShowTranscript(false); // Reset transcript visibility when opening a note
    } else {
      // Reset note when dialog closes
      setNote(null);
    }
  }, [noteId, open, toast]);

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
          <div className="flex-1 flex justify-center items-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500"></div>
          </div>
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
            
            {note.content && (
              <div className="border-t border-gray-200 p-4 mt-auto">
                <Collapsible 
                  open={showTranscript} 
                  onOpenChange={setShowTranscript}
                  className="w-full"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-gray-700">Full Transcript</h3>
                    <CollapsibleTrigger className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors flex items-center">
                      {showTranscript ? (
                        <>
                          <span>Hide Transcript</span>
                          <ChevronUp size={14} className="ml-1" />
                        </>
                      ) : (
                        <>
                          <span>Show Transcript</span>
                          <ChevronDown size={14} className="ml-1" />
                        </>
                      )}
                    </CollapsibleTrigger>
                  </div>
                  
                  <CollapsibleContent className="mt-2">
                    <TranscriptDisplay 
                      content={note.content} 
                      isRTL={isRTL} 
                    />
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex justify-center items-center text-gray-500">
            Note not found
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NoteDialog;
