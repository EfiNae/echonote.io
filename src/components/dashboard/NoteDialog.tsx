
import { Note } from '@/types/notes';
import { X, Edit, Trash2, Maximize2, Minimize2, ChevronDown, ChevronUp, Bold, Italic, List, AlignLeft, AlignCenter, AlignRight, Type, Save, X as Cancel } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { supabase } from '@/integrations/supabase/client';
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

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
  const { toast } = useToast();
  const [isExpanded, setIsExpanded] = useState(false);
  const [contentHeight, setContentHeight] = useState('90vh');
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(note.title);
  const [editedSummary, setEditedSummary] = useState(note.summary);
  const [editedContent, setEditedContent] = useState(note.content);
  const editorRef = useRef<HTMLDivElement>(null);
  const [selectedText, setSelectedText] = useState('');
  const [selectionRange, setSelectionRange] = useState<Range | null>(null);
  const [currentAlignment, setCurrentAlignment] = useState<'left' | 'center' | 'right'>(
    isRTL(note.summary) ? 'right' : 'left'
  );
  const [currentFontSize, setCurrentFontSize] = useState<'normal' | 'large' | 'small'>('normal');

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

  // Handle selection in the editor
  useEffect(() => {
    const handleSelectionChange = () => {
      if (!isEditing) return;
      
      const selection = window.getSelection();
      if (selection && selection.toString()) {
        setSelectedText(selection.toString());
        if (selection.rangeCount > 0) {
          setSelectionRange(selection.getRangeAt(0));
        }
      } else {
        setSelectedText('');
        setSelectionRange(null);
      }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [isEditing]);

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

  // Function to format the full transcript with improved structure for Hebrew/RTL text
  const formatFullTranscript = (transcript: string) => {
    const isHebrewText = isRTL(transcript);
    
    // Split by periods, question marks, or exclamation marks, preserving the delimiter
    const sentences = transcript.split(/([.!?]+)/).reduce((result, part, i, arr) => {
      // If it's even, it's the content, if it's odd, it's the delimiter
      if (i % 2 === 0) {
        const nextPart = arr[i + 1] || '';
        result.push(part + nextPart);
      }
      return result;
    }, [] as string[]);

    // Format each sentence
    const formattedText = sentences
      .filter(sentence => sentence.trim().length > 0)
      .map(sentence => {
        const trimmedSentence = sentence.trim();
        
        // Apply formatting and RTL/LTR direction
        return `<p class="mb-3 text-gray-700 ${isHebrewText ? 'text-right' : 'text-left'}" 
                  dir="${isHebrewText ? 'rtl' : 'ltr'}">
                  ${enhanceTextFormatting(trimmedSentence, isHebrewText)}
                </p>`;
      })
      .join('');
    
    return { __html: formattedText };
  };

  // Helper function to enhance text formatting with bolding key terms and proper punctuation
  const enhanceTextFormatting = (text: string, isRtl: boolean) => {
    // Bold important phrases based on language
    let formatted = text;
    
    if (isRtl) {
      // Hebrew terms
      formatted = formatted
        .replace(/(פגישה|אירוע|דיון|שיחה|שיעור|הרצאה|נושא|חשוב|לתשומת לב|לסיכום)/gi, '<strong class="text-gray-900">$1</strong>')
        .replace(/(מנכ"ל|סמנכ"ל|מנהל|עובד|לקוח|ספק)/gi, '<strong class="text-gray-900">$1</strong>')
        .replace(/(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/g, '<strong class="text-gray-900">$1</strong>') // Date formats
        .replace(/(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)/gi, '<strong class="text-gray-900">$1</strong>'); // Time formats
    } else {
      // English terms
      formatted = formatted
        .replace(/(Meeting|Event|Discussion|Session|Conference|Important|Note|Summary)/gi, '<strong class="text-gray-900">$1</strong>')
        .replace(/\b(CEO|CTO|CFO|Manager|Client|Customer|Vendor)\b/g, '<strong class="text-gray-900">$1</strong>')
        .replace(/(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/g, '<strong class="text-gray-900">$1</strong>') // Date formats
        .replace(/(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)/gi, '<strong class="text-gray-900">$1</strong>'); // Time formats
    }
    
    return formatted;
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
          return `<li class="mb-2 text-gray-700 ${isRTL(bulletContent) ? 'mr-4 text-right' : 'ml-4 text-left'}" dir="${dir}">${formattedContent}</li>`;
        }
        
        // Format numbered lists with enhanced styling and RTL support
        if (line.match(/^\d+\.\s/)) {
          const listContent = line.replace(/^\d+\.\s/, '');
          const formattedContent = listContent
            .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
            .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
          return `<li class="mb-2 text-gray-700 ${isRTL(listContent) ? 'mr-4 text-right' : 'ml-4 text-left'}" dir="${dir}">${formattedContent}</li>`;
        }
        
        // Regular paragraphs with RTL support and bold formatting
        if (line) {
          const formattedContent = line
            .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
            .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
          return `<p class="mb-3 text-gray-700 ${textAlignment}" dir="${dir}">${formattedContent}</p>`;
        }
        
        return '';
      })
      .join('');

    return { __html: formattedSummary };
  };

  // Function to save the edited note
  const saveEditedNote = async () => {
    try {
      const { error } = await supabase
        .from('notes')
        .update({
          title: editedTitle,
          summary: editedSummary,
          content: editedContent
        })
        .eq('id', note.id);

      if (error) throw error;
      
      toast({
        title: "Note updated",
        description: "Your changes have been saved successfully.",
      });
      
      setIsEditing(false);
      
      // Refresh note data (You would need to implement this in the parent component)
      window.location.reload(); // Simple refresh for now
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error saving note",
        description: error.message || "An error occurred while saving your note.",
      });
    }
  };

  // Formatting functions for the editor toolbar
  const applyFormatting = (format: 'bold' | 'italic' | 'list' | 'heading') => {
    if (!editorRef.current || !selectionRange) return;

    const selection = window.getSelection();
    if (!selection) return;

    // Save current selection
    const range = selectionRange.cloneRange();
    
    // Apply formatting based on the selected format
    let formattedText = '';
    const selectedText = range.toString();
    
    switch (format) {
      case 'bold':
        formattedText = `**${selectedText}**`;
        break;
      case 'italic':
        formattedText = `_${selectedText}_`;
        break;
      case 'list':
        formattedText = selectedText.split('\n').map(line => `- ${line}`).join('\n');
        break;
      case 'heading':
        formattedText = `## ${selectedText}`;
        break;
      default:
        formattedText = selectedText;
    }

    // Replace selected text with formatted text in the textarea
    if (document.activeElement === editorRef.current) {
      // For content
      const newContent = editedContent.substring(0, range.startOffset) + 
                         formattedText + 
                         editedContent.substring(range.endOffset);
      setEditedContent(newContent);
    }
  };

  // Change alignment of the text
  const changeAlignment = (alignment: 'left' | 'center' | 'right') => {
    setCurrentAlignment(alignment);
    
    if (editorRef.current) {
      editorRef.current.style.textAlign = alignment;
    }
  };

  // Change font size
  const changeFontSize = (size: 'normal' | 'large' | 'small') => {
    setCurrentFontSize(size);
    
    if (editorRef.current) {
      switch (size) {
        case 'small':
          editorRef.current.style.fontSize = '0.875rem';
          break;
        case 'large':
          editorRef.current.style.fontSize = '1.25rem';
          break;
        case 'normal':
        default:
          editorRef.current.style.fontSize = '1rem';
      }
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
        <div className={`flex justify-between items-center p-5 border-b bg-white sticky top-0 z-10 ${
          isRTL(note.title) ? 'flex-row-reverse' : 'flex-row'
        }`}>
          <div className="flex items-center">
            {isEditing ? (
              <Input
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className={`font-semibold text-xl text-gray-800 ${
                  isRTL(editedTitle) ? 'text-right' : 'text-left'
                }`}
                dir={isRTL(editedTitle) ? 'rtl' : 'ltr'}
              />
            ) : (
              <h3 className={`font-semibold text-xl text-gray-800 ${
                isRTL(note.title) ? 'text-right' : 'text-left'
              }`} dir={isRTL(note.title) ? 'rtl' : 'ltr'}>
                {note.title}
              </h3>
            )}
          </div>
          <div className={`flex items-center space-x-2 ${
            isRTL(note.title) ? 'flex-row-reverse space-x-reverse' : ''
          }`}>
            {isEditing ? (
              <>
                <button 
                  className="p-2 text-green-600 hover:text-green-800 transition-colors rounded-lg hover:bg-gray-100"
                  onClick={saveEditedNote}
                >
                  <Save size={18} />
                </button>
                <button 
                  className="p-2 text-gray-500 hover:text-red-600 transition-colors rounded-lg hover:bg-gray-100"
                  onClick={() => setIsEditing(false)}
                >
                  <Cancel size={18} />
                </button>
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
              </>
            )}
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
          </div>
        </div>
        
        {isEditing && (
          <div className="border-b border-gray-200 p-3 bg-gray-50 flex flex-wrap gap-2 overflow-x-auto">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => applyFormatting('bold')}
              className="h-9 px-2.5"
            >
              <Bold size={16} />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => applyFormatting('italic')}
              className="h-9 px-2.5"
            >
              <Italic size={16} />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => applyFormatting('list')}
              className="h-9 px-2.5"
            >
              <List size={16} />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => applyFormatting('heading')}
              className="h-9 px-2.5"
            >
              <Type size={16} />
            </Button>
            <div className="border-l border-gray-300 mx-1 h-9"></div>
            <Button 
              variant={currentAlignment === 'left' ? "default" : "outline"} 
              size="sm" 
              onClick={() => changeAlignment('left')}
              className="h-9 px-2.5"
            >
              <AlignLeft size={16} />
            </Button>
            <Button 
              variant={currentAlignment === 'center' ? "default" : "outline"} 
              size="sm" 
              onClick={() => changeAlignment('center')}
              className="h-9 px-2.5"
            >
              <AlignCenter size={16} />
            </Button>
            <Button 
              variant={currentAlignment === 'right' ? "default" : "outline"} 
              size="sm" 
              onClick={() => changeAlignment('right')}
              className="h-9 px-2.5"
            >
              <AlignRight size={16} />
            </Button>
            <div className="border-l border-gray-300 mx-1 h-9"></div>
            <Button 
              variant={currentFontSize === 'small' ? "default" : "outline"} 
              size="sm" 
              onClick={() => changeFontSize('small')}
              className="h-9 px-2.5"
            >
              <span className="text-xs">A</span>
            </Button>
            <Button 
              variant={currentFontSize === 'normal' ? "default" : "outline"} 
              size="sm" 
              onClick={() => changeFontSize('normal')}
              className="h-9 px-2.5"
            >
              <span>A</span>
            </Button>
            <Button 
              variant={currentFontSize === 'large' ? "default" : "outline"} 
              size="sm" 
              onClick={() => changeFontSize('large')}
              className="h-9 px-2.5"
            >
              <span className="text-lg">A</span>
            </Button>
          </div>
        )}
        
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
            
            {isEditing ? (
              <Textarea
                ref={editorRef as React.RefObject<HTMLTextAreaElement>}
                value={editedSummary}
                onChange={(e) => setEditedSummary(e.target.value)}
                dir={isRTL(editedSummary) ? 'rtl' : 'ltr'}
                className={`min-h-[150px] ${isRTL(editedSummary) ? 'text-right' : 'text-left'}`}
                style={{ 
                  textAlign: currentAlignment,
                  fontSize: currentFontSize === 'small' ? '0.875rem' : 
                            currentFontSize === 'large' ? '1.25rem' : '1rem'
                }}
              />
            ) : (
              <div 
                className="prose max-w-none text-gray-600"
                dangerouslySetInnerHTML={formatSummary(note.summary)}
              />
            )}
          </div>
          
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
              {!isTranscriptOpen && (
                <p className="line-clamp-3">{formatTranscriptPreview(note.content)}</p>
              )}
            </div>
            
            <CollapsibleContent>
              {isEditing ? (
                <Textarea
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  dir={isRTL(editedContent) ? 'rtl' : 'ltr'}
                  className={`min-h-[200px] mt-4 ${isRTL(editedContent) ? 'text-right' : 'text-left'}`}
                  style={{ 
                    textAlign: currentAlignment,
                    fontSize: currentFontSize === 'small' ? '0.875rem' : 
                              currentFontSize === 'large' ? '1.25rem' : '1rem'
                  }}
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
