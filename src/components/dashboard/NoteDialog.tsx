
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
  const [editedSummary, setEditedSummary] = useState(note.summary);
  const [selectedText, setSelectedText] = useState('');
  const [showToolbar, setShowToolbar] = useState(false);
  const [toolbarPosition, setToolbarPosition] = useState({ top: 0, left: 0 });
  
  // Add history for undo/redo functionality
  const [contentHistory, setContentHistory] = useState<string[]>([note.content]);
  const [summaryHistory, setSummaryHistory] = useState<string[]>([note.summary]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [summaryHistoryIndex, setSummaryHistoryIndex] = useState(0);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const contentEditableRef = useRef<HTMLDivElement>(null);
  const summaryEditableRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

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
    setSummaryHistory([note.summary]);
    setHistoryIndex(0);
    setSummaryHistoryIndex(0);
    setEditedContent(note.content);
    setEditedSummary(note.summary);
    setEditedTitle(note.title);
  }, [note]);

  // When entering edit mode, always expand transcript
  useEffect(() => {
    if (isEditing) {
      setIsTranscriptOpen(true);
    }
  }, [isEditing]);

  // Monitor text selection for showing/hiding toolbar
  useEffect(() => {
    const checkSelection = () => {
      const selection = window.getSelection();
      if (selection && selection.toString().trim() !== '' && isEditing) {
        setSelectedText(selection.toString());
        
        // Get selection coordinates to position toolbar
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        // Position toolbar above selection
        if (toolbarRef.current) {
          const toolbarHeight = toolbarRef.current.offsetHeight;
          setToolbarPosition({
            top: rect.top - toolbarHeight - 10,
            left: rect.left + (rect.width / 2) - (toolbarRef.current.offsetWidth / 2)
          });
        }
        
        setShowToolbar(true);
      } else if (selection && selection.toString().trim() === '') {
        setShowToolbar(false);
      }
    };
    
    document.addEventListener('selectionchange', checkSelection);
    return () => document.removeEventListener('selectionchange', checkSelection);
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

  // Handle summary change with history tracking
  const handleSummaryChange = () => {
    if (summaryEditableRef.current) {
      const newSummary = summaryEditableRef.current.innerHTML;
      
      // Only add to history if summary has changed
      if (newSummary !== editedSummary) {
        setEditedSummary(newSummary);
        
        // Add new summary to history, removing any "future" states if we're not at the end
        const newHistory = summaryHistory.slice(0, summaryHistoryIndex + 1);
        newHistory.push(newSummary);
        
        // Limit history size to prevent memory issues
        if (newHistory.length > 50) {
          newHistory.shift();
        }
        
        setSummaryHistory(newHistory);
        setSummaryHistoryIndex(newHistory.length - 1);
      }
    }
  };

  // Undo function - handles both content and summary
  const handleUndo = () => {
    // Check which element is currently focused to determine what to undo
    const activeElement = document.activeElement;
    
    if (summaryEditableRef.current && summaryEditableRef.current.contains(activeElement) && summaryHistoryIndex > 0) {
      // Undo summary changes
      const newIndex = summaryHistoryIndex - 1;
      setSummaryHistoryIndex(newIndex);
      setEditedSummary(summaryHistory[newIndex]);
      
      // Update the contentEditable div
      if (summaryEditableRef.current) {
        summaryEditableRef.current.innerHTML = summaryHistory[newIndex];
      }
    } else if (historyIndex > 0) {
      // Undo content changes (default)
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setEditedContent(contentHistory[newIndex]);
      
      // Update the contentEditable div
      if (contentEditableRef.current) {
        contentEditableRef.current.innerHTML = contentHistory[newIndex];
      }
    }
  };

  // Redo function - handles both content and summary
  const handleRedo = () => {
    // Check which element is currently focused to determine what to redo
    const activeElement = document.activeElement;
    
    if (summaryEditableRef.current && summaryEditableRef.current.contains(activeElement) && summaryHistoryIndex < summaryHistory.length - 1) {
      // Redo summary changes
      const newIndex = summaryHistoryIndex + 1;
      setSummaryHistoryIndex(newIndex);
      setEditedSummary(summaryHistory[newIndex]);
      
      // Update the contentEditable div
      if (summaryEditableRef.current) {
        summaryEditableRef.current.innerHTML = summaryHistory[newIndex];
      }
    } else if (historyIndex < contentHistory.length - 1) {
      // Redo content changes (default)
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
      // Get latest content and summary from refs
      let updatedContent = editedContent;
      let updatedSummary = editedSummary;
      
      if (contentEditableRef.current && isEditing) {
        updatedContent = contentEditableRef.current.innerHTML;
      }
      
      if (summaryEditableRef.current && isEditing) {
        updatedSummary = summaryEditableRef.current.innerHTML;
      }
      
      await updateNote(note.id, {
        title: editedTitle,
        content: updatedContent,
        summary: updatedSummary
      });
      
      // Reset editing state and update local state
      setIsEditing(false);
      setEditedContent(updatedContent);
      setEditedSummary(updatedSummary);
      
      // Reset history with the new content
      setContentHistory([updatedContent]);
      setSummaryHistory([updatedSummary]);
      setHistoryIndex(0);
      setSummaryHistoryIndex(0);
      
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
    setEditedSummary(note.summary);
    
    // Reset the content in the DOM
    if (contentEditableRef.current) {
      contentEditableRef.current.innerHTML = note.content;
    }
    
    if (summaryEditableRef.current) {
      summaryEditableRef.current.innerHTML = note.summary;
    }
    
    // Reset history
    setContentHistory([note.content]);
    setSummaryHistory([note.summary]);
    setHistoryIndex(0);
    setSummaryHistoryIndex(0);
  };
  
  // Function to apply formatting commands to the editable content
  const executeCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    
    // After executing command, get the updated content based on which element is focused
    const activeElement = document.activeElement;
    
    if (summaryEditableRef.current && summaryEditableRef.current.contains(activeElement)) {
      handleSummaryChange();
    } else {
      handleContentChange();
    }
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
          
          {isEditing && showToolbar && (
            <div 
              ref={toolbarRef}
              className="absolute bg-white shadow-lg rounded-md z-50 p-1"
              style={{
                top: `${Math.max(10, toolbarPosition.top)}px`,
                left: `${Math.max(10, toolbarPosition.left)}px`,
              }}
            >
              <NoteEditToolbar 
                executeCommand={executeCommand}
                isRTL={isRTL(note.content)}
                onUndo={handleUndo}
                onRedo={handleRedo}
              />
            </div>
          )}
          
          {isEditing && (
            <div className="sticky top-0 z-20 bg-white shadow-md rounded-md mb-6">
              <NoteEditToolbar 
                executeCommand={executeCommand}
                isRTL={isRTL(note.content)}
                onUndo={handleUndo}
                onRedo={handleRedo}
              />
            </div>
          )}
          
          <NoteSummary 
            summary={note.summary} 
            isEditing={isEditing}
            editedSummary={editedSummary}
            summaryEditableRef={summaryEditableRef}
            onSummaryChange={handleSummaryChange}
          />
          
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
