
import { Note } from '@/types/notes';
import { useState, useEffect, useRef } from 'react';
import { updateNote } from '@/services/noteService';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from "@/components/ui/use-toast";
import NoteEditToolbar from './notes/NoteEditToolbar';
import NoteDialogHeader from './notes/NoteDialogHeader';
import NoteSummary from './notes/NoteSummary';
import NoteTranscript from './notes/NoteTranscript';
import { isRTL } from './notes/dialog-utils';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [contentHeight, setContentHeight] = useState('90vh');
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(note.content);
  const [editedTitle, setEditedTitle] = useState(note.title);
  
  // Add history for undo/redo functionality
  const [contentHistory, setContentHistory] = useState<string[]>([note.content]);
  const [historyIndex, setHistoryIndex] = useState(0);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const contentEditableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isExpanded) {
      setContentHeight('100vh');
      document.body.style.overflow = 'hidden';
    } else {
      setContentHeight('90vh');
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isExpanded]);

  // Reset history when note changes
  useEffect(() => {
    setContentHistory([note.content]);
    setHistoryIndex(0);
    setEditedContent(note.content);
    setEditedTitle(note.title);
  }, [note]);

  // When entering edit mode, always expand transcript
  useEffect(() => {
    if (isEditing) {
      setIsTranscriptOpen(true);
    }
  }, [isEditing]);

  // Handle content change with history tracking
  const handleContentChange = () => {
    if (contentEditableRef.current) {
      const newContent = contentEditableRef.current.innerHTML;
      
      // Only add to history if content has changed
      if (newContent !== editedContent) {
        setEditedContent(newContent);
        
        // Add new content to history, removing any "future" states if we're not at the end
        const newHistory = contentHistory.slice(0, historyIndex + 1);
        newHistory.push(newContent);
        
        // Limit history size to prevent memory issues (optional)
        if (newHistory.length > 50) {
          newHistory.shift();
        }
        
        setContentHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
      }
    }
  };

  // Undo function
  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setEditedContent(contentHistory[newIndex]);
      
      // Update the contentEditable div
      if (contentEditableRef.current) {
        contentEditableRef.current.innerHTML = contentHistory[newIndex];
      }
    }
  };

  // Redo function
  const handleRedo = () => {
    if (historyIndex < contentHistory.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setEditedContent(contentHistory[newIndex]);
      
      // Update the contentEditable div
      if (contentEditableRef.current) {
        contentEditableRef.current.innerHTML = contentHistory[newIndex];
      }
    }
  };

  const handleSaveNote = async () => {
    try {
      // If we're editing, get content from the contentEditable div
      let updatedContent = editedContent;
      if (contentEditableRef.current && isEditing) {
        updatedContent = contentEditableRef.current.innerHTML;
      }
      
      await updateNote(note.id, {
        title: editedTitle,
        content: updatedContent
      });
      
      // Reset editing state and update local state
      setIsEditing(false);
      setEditedContent(updatedContent);
      
      // Reset history with the new content
      setContentHistory([updatedContent]);
      setHistoryIndex(0);
      
      // Refresh notes data
      await queryClient.invalidateQueries({ queryKey: ['notes'] });
      
      toast({
        title: "Note updated",
        description: "Your note has been updated successfully.",
      });
    } catch (error) {
      console.error('Error updating note:', error);
      toast({
        variant: "destructive",
        title: "Error updating note",
        description: "Failed to update note. Please try again.",
      });
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset to original values
    setEditedTitle(note.title);
    setEditedContent(note.content);
    
    // Reset the content in the DOM
    if (contentEditableRef.current) {
      contentEditableRef.current.innerHTML = note.content;
    }
    
    // Reset history
    setContentHistory([note.content]);
    setHistoryIndex(0);
  };
  
  // Function to apply formatting commands to the editable content
  const executeCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    
    // After executing command, get the updated content and add to history
    handleContentChange();
  };

  return (
    <div 
      className={`fixed inset-0 bg-black/40 flex items-center justify-center z-50 backdrop-blur-sm transition-all duration-300 ${
        isExpanded ? 'p-0' : 'p-4'
      }`}
    >
      <div 
        className={`bg-white rounded-xl shadow-2xl w-full flex flex-col overflow-hidden transition-all duration-300 ${
          isExpanded 
            ? 'max-w-full h-screen rounded-none' 
            : 'max-w-4xl max-h-[90vh]'
        }`}
      >
        <NoteDialogHeader 
          title={note.title}
          isEditing={isEditing}
          isExpanded={isExpanded}
          editedTitle={editedTitle}
          onTitleChange={setEditedTitle}
          onSave={handleSaveNote}
          onCancel={handleCancelEdit}
          onToggleExpand={() => setIsExpanded(!isExpanded)}
          onEdit={() => setIsEditing(true)}
          onPin={() => onPin(note.id, note.pinned)}
          onDelete={() => onDelete(note.id)}
          onClose={onClose}
        />
        
        <div className="flex-1 overflow-y-auto p-6">
          <div className={`flex mb-4 ${isRTL(note.title) ? 'justify-end' : 'justify-start'}`}>
            <div className="text-xs text-gray-500">
              {note.created_at && new Date(note.created_at).toLocaleDateString()}
            </div>
          </div>
          
          <NoteSummary summary={note.summary} isEditing={isEditing} />
          
          {isEditing && (
            <div className="sticky top-0 z-20 bg-white shadow-md rounded-md">
              <NoteEditToolbar 
                executeCommand={executeCommand}
                isRTL={isRTL(note.content)}
                onUndo={historyIndex > 0 ? handleUndo : undefined}
                onRedo={historyIndex < contentHistory.length - 1 ? handleRedo : undefined}
              />
            </div>
          )}
          
          <NoteTranscript 
            content={note.content}
            isTranscriptOpen={isTranscriptOpen}
            isEditing={isEditing}
            editedContent={editedContent}
            contentEditableRef={contentEditableRef}
            onTranscriptOpenChange={setIsTranscriptOpen}
            onContentChange={handleContentChange}
          />
        </div>
      </div>
    </div>
  );
};

export default NoteDialog;
