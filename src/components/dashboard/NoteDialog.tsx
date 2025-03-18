
import { Note } from '@/types/notes';
import { X, Edit, Trash2, Maximize2, Minimize2, ChevronDown, ChevronUp, Save } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { updateNote } from '@/services/noteService';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from "@/components/ui/use-toast";
import { Button } from "../ui/button";
import NoteEditToolbar from './notes/NoteEditToolbar';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

// Function to detect if text is Hebrew (or RTL)
const isRTL = (text: string) => {
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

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

  // Function to format the transcript for preview
  const formatTranscriptPreview = (transcript: string) => {
    // Get first 150 characters or first paragraph, whichever is shorter
    const firstParagraphEnd = transcript.indexOf('\n\n');
    const previewLength = firstParagraphEnd > 0 && firstParagraphEnd < 150 
      ? firstParagraphEnd 
      : Math.min(150, transcript.length);
    
    const preview = transcript.substring(0, previewLength).trim();
    return preview + (transcript.length > previewLength ? '...' : '');
  };

  // Function to format the full transcript with improved structure
  const formatFullTranscript = (transcript: string) => {
    const isHebrewText = isRTL(transcript);
    const paragraphs = transcript.split(/\n\s*\n/); // Split by empty lines
    
    const formattedParagraphs = paragraphs.map(paragraph => {
      // Add structure by formatting sentences
      let formattedParagraph = paragraph
        .split(/\.(?=\s|$)/) // Split by period followed by whitespace or end of string
        .filter(sentence => sentence.trim().length > 0) // Remove empty sentences
        .map(sentence => {
          const trimmedSentence = sentence.trim();
          return `<p class="mb-2 text-gray-700 ${isHebrewText ? 'text-right' : 'text-left'}" dir="${isHebrewText ? 'rtl' : 'ltr'}">${trimmedSentence}${!trimmedSentence.endsWith('.') ? '.' : ''}</p>`;
        })
        .join('');
      
      // Bold important phrases (like dates, names, or key terms)
      formattedParagraph = formattedParagraph
        .replace(/(Meeting|Event|Discussion|Session|Conference|פגישה|אירוע|דיון|שיחה|שיעור|הרצאה)/gi, '<strong class="text-gray-800">$1</strong>')
        .replace(/\b(GTM|PMM|PR|CEO|CTO|PM)\b/g, '<strong class="text-gray-800">$1</strong>')
        .replace(/(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/g, '<strong class="text-gray-800">$1</strong>') // Date formats
        .replace(/(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)/gi, '<strong class="text-gray-800">$1</strong>'); // Time formats
      
      return formattedParagraph;
    }).join('');
    
    return { __html: formattedParagraphs };
  };

  // Function to format the summary with markdown-style formatting and RTL support
  const formatSummary = (summary: string) => {
    const formattedSummary = summary
      .split('\n')
      .map((line) => {
        // Determine text direction
        const dir = isRTL(line) ? 'rtl' : 'ltr';
        const textAlignment = isRTL(line) ? 'text-right' : 'text-left';
        
        // Format headers
        if (line.match(/^#+\s/)) {
          const headerContent = line.replace(/^#+\s/, '');
          return `<h3 class="text-lg font-semibold mt-4 mb-2 text-gray-900 ${textAlignment}" dir="${dir}">${headerContent}</h3>`;
        }
        
        // Format bullet points with enhanced styling and RTL support
        if (line.match(/^[-*•]\s/)) {
          const bulletContent = line.replace(/^[-*•]\s/, '');
          const formattedContent = bulletContent
            .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
            .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
          return `<li class="mb-1 text-gray-700 ${isRTL(bulletContent) ? 'mr-4 text-right' : 'ml-4 text-left'}" dir="${dir}">${formattedContent}</li>`;
        }
        
        // Format numbered lists with enhanced styling and RTL support
        if (line.match(/^\d+\.\s/)) {
          const listContent = line.replace(/^\d+\.\s/, '');
          const formattedContent = listContent
            .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
            .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
          return `<li class="mb-1 text-gray-700 ${isRTL(listContent) ? 'mr-4 text-right' : 'ml-4 text-left'}" dir="${dir}">${formattedContent}</li>`;
        }
        
        // Regular paragraphs with RTL support and bold formatting
        if (line) {
          const formattedContent = line
            .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
            .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
          return `<p class="mb-2 text-gray-700 ${textAlignment}" dir="${dir}">${formattedContent}</p>`;
        }
        
        return '';
      })
      .join('');

    return { __html: formattedSummary };
  };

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
        <div className={`flex justify-between items-center p-5 border-b bg-white sticky top-0 z-10 ${
          isRTL(note.title) ? 'flex-row-reverse' : 'flex-row'
        }`}>
          <div className="flex items-center">
            {!isEditing ? (
              <h3 className={`font-semibold text-xl text-gray-800 ${
                isRTL(note.title) ? 'text-right' : 'text-left'
              }`} dir={isRTL(note.title) ? 'rtl' : 'ltr'}>
                {note.title}
              </h3>
            ) : (
              <input
                type="text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className={`font-semibold text-xl text-gray-800 bg-transparent border-b border-gray-200 focus:outline-none focus:border-indigo-500 ${
                  isRTL(note.title) ? 'text-right' : 'text-left'
                }`}
                dir={isRTL(note.title) ? 'rtl' : 'ltr'}
              />
            )}
          </div>
          <div className={`flex items-center space-x-2 ${
            isRTL(note.title) ? 'flex-row-reverse space-x-reverse' : ''
          }`}>
            {isEditing ? (
              <>
                <Button 
                  className="ml-2"
                  onClick={handleSaveNote}
                >
                  <Save size={18} className="mr-1" />
                  Save
                </Button>
                <Button 
                  variant="outline"
                  onClick={handleCancelEdit}
                >
                  <X size={18} className="mr-1" />
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <button 
                  className="p-2 text-gray-500 hover:text-indigo-600 transition-colors rounded-lg hover:bg-gray-100"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit size={18} />
                </button>
                <button 
                  className="p-2 text-gray-500 hover:text-amber-500 transition-colors rounded-lg hover:bg-gray-100"
                  onClick={() => onPin(note.id, note.pinned)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <button 
                  className="p-2 text-gray-500 hover:text-red-600 transition-colors rounded-lg hover:bg-gray-100"
                  onClick={() => onDelete(note.id)}
                >
                  <Trash2 size={18} />
                </button>
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100"
                >
                  {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </button>
                <button 
                  onClick={onClose}
                  className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100 ml-2"
                >
                  <X size={20} />
                </button>
              </>
            )}
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6">
          <div className={`flex mb-4 ${isRTL(note.title) ? 'justify-end' : 'justify-start'}`}>
            <div className="text-xs text-gray-500">
              {note.created_at && new Date(note.created_at).toLocaleDateString()}
            </div>
          </div>
          
          <div className={`bg-gray-50 p-6 rounded-lg mb-6 ${
            isRTL(note.summary) ? 'text-right' : 'text-left'
          }`}>
            <h4 className="text-sm font-medium text-gray-700 mb-4">AI Summary</h4>
            <div 
              className="prose max-w-none text-gray-600"
              dangerouslySetInnerHTML={formatSummary(note.summary)}
            />
          </div>
          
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
          
          <Collapsible 
            open={isTranscriptOpen} 
            onOpenChange={setIsTranscriptOpen}
            className="border border-gray-100 rounded-lg p-4 mt-6"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-gray-700">Full Transcript</h4>
              <CollapsibleTrigger asChild>
                <button className="flex items-center text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
                  {isTranscriptOpen ? (
                    <>
                      <span>Show less</span>
                      <ChevronUp size={16} className="ml-1" />
                    </>
                  ) : (
                    <>
                      <span>Show more</span>
                      <ChevronDown size={16} className="ml-1" />
                    </>
                  )}
                </button>
              </CollapsibleTrigger>
            </div>
            
            <div className={`mt-2 pb-2 text-gray-700 whitespace-pre-wrap ${
              isRTL(note.content) ? 'text-right' : 'text-left'
            }`} dir={isRTL(note.content) ? 'rtl' : 'ltr'}>
              {!isTranscriptOpen && !isEditing && (
                <p className="line-clamp-3">{formatTranscriptPreview(note.content)}</p>
              )}
            </div>
            
            <CollapsibleContent>
              {isEditing ? (
                <div 
                  ref={contentEditableRef}
                  contentEditable={true}
                  suppressContentEditableWarning={true}
                  className={`mt-4 prose max-w-none outline-none p-2 min-h-[200px] ${
                    isRTL(note.content) ? 'text-right' : 'text-left'
                  }`}
                  dir={isRTL(note.content) ? 'rtl' : 'ltr'}
                  dangerouslySetInnerHTML={{ __html: editedContent }}
                  onInput={handleContentChange}
                  onBlur={handleContentChange}
                  onKeyUp={handleContentChange}
                />
              ) : (
                <div 
                  className="mt-4 prose max-w-none"
                  dangerouslySetInnerHTML={formatFullTranscript(note.content)}
                />
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>
    </div>
  );
};

export default NoteDialog;
