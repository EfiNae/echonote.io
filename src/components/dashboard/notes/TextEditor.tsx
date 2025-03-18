
import React, { useState, useRef, useEffect } from 'react';
import { 
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, 
  Heading1, Heading2, TextQuote, List, ListOrdered, 
  ArrowUpRight, ArrowDownRight, Paintbrush, Check, X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type TextFormat = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  heading: null | 'h1' | 'h2';
  quote: boolean;
  list: null | 'bullet' | 'ordered';
  size: 'small' | 'normal' | 'large';
  color: string;
};

interface TextEditorProps {
  initialContent: string;
  initialTitle: string;
  initialSummary?: string;
  onSave: (title: string, content: string) => void;
  onCancel: () => void;
  isRTL?: boolean;
  inlineMode?: boolean;
}

// Function to detect if text is Hebrew (or RTL)
const isRTL = (text: string) => {
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

const TextEditor: React.FC<TextEditorProps> = ({ 
  initialContent, 
  initialTitle,
  initialSummary,
  onSave, 
  onCancel,
  isRTL: propIsRTL = false,
  inlineMode = false
}) => {
  const [content, setContent] = useState(initialContent);
  const [title, setTitle] = useState(initialTitle);
  const [currentFormat, setCurrentFormat] = useState<TextFormat>({
    bold: false,
    italic: false,
    underline: false,
    align: propIsRTL ? 'right' : 'left',
    heading: null,
    quote: false,
    list: null,
    size: 'normal',
    color: '#000000'
  });
  
  const editorRef = useRef<HTMLDivElement>(null);
  const colorPickerRef = useRef<HTMLInputElement>(null);
  
  const detectTextDirection = propIsRTL || (initialContent && isRTL(initialContent));
  
  // Function to apply command and update format state
  const applyCommand = (command: string, showUI = false, value: string | undefined = undefined) => {
    document.execCommand(command, showUI, value);
    // Get current selection to check format after command
    checkFormats();
  };
  
  const handleBold = () => {
    applyCommand('bold');
    setCurrentFormat(prev => ({ ...prev, bold: !prev.bold }));
  };
  
  const handleItalic = () => {
    applyCommand('italic');
    setCurrentFormat(prev => ({ ...prev, italic: !prev.italic }));
  };
  
  const handleUnderline = () => {
    applyCommand('underline');
    setCurrentFormat(prev => ({ ...prev, underline: !prev.underline }));
  };
  
  const handleAlign = (align: 'left' | 'center' | 'right') => {
    const alignCommand = align === 'left' ? 'justifyLeft' : align === 'center' ? 'justifyCenter' : 'justifyRight';
    applyCommand(alignCommand);
    setCurrentFormat(prev => ({ ...prev, align }));
  };
  
  const handleHeading = (headingType: 'h1' | 'h2' | null) => {
    if (headingType) {
      applyCommand('formatBlock', false, `<${headingType}>`);
    } else {
      applyCommand('formatBlock', false, '<p>');
    }
    setCurrentFormat(prev => ({ ...prev, heading: headingType }));
  };
  
  const handleQuote = () => {
    applyCommand('formatBlock', false, '<blockquote>');
    setCurrentFormat(prev => ({ ...prev, quote: !prev.quote }));
  };
  
  const handleList = (listType: 'bullet' | 'ordered' | null) => {
    if (listType === 'bullet') {
      applyCommand('insertUnorderedList');
    } else if (listType === 'ordered') {
      applyCommand('insertOrderedList');
    }
    setCurrentFormat(prev => ({ ...prev, list: listType }));
  };
  
  const handleSize = (size: 'small' | 'normal' | 'large') => {
    let fontSize = '1em';
    if (size === 'small') fontSize = '0.8em';
    if (size === 'large') fontSize = '1.4em';
    
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const span = document.createElement('span');
      span.style.fontSize = fontSize;
      
      range.surroundContents(span);
    } else {
      applyCommand('fontSize', false, fontSize === '0.8em' ? '1' : fontSize === '1.4em' ? '4' : '3');
    }
    
    setCurrentFormat(prev => ({ ...prev, size }));
  };
  
  const handleColor = () => {
    if (colorPickerRef.current) {
      colorPickerRef.current.click();
    }
  };
  
  const applyColor = (e: React.ChangeEvent<HTMLInputElement>) => {
    const color = e.target.value;
    applyCommand('foreColor', false, color);
    setCurrentFormat(prev => ({ ...prev, color }));
  };
  
  const checkFormats = () => {
    const formats: Partial<TextFormat> = {};
    formats.bold = document.queryCommandState('bold');
    formats.italic = document.queryCommandState('italic');
    formats.underline = document.queryCommandState('underline');
    
    // Check alignment
    if (document.queryCommandState('justifyLeft')) formats.align = 'left';
    if (document.queryCommandState('justifyCenter')) formats.align = 'center';
    if (document.queryCommandState('justifyRight')) formats.align = 'right';
    
    // Check if current selection has a list
    if (document.queryCommandState('insertUnorderedList')) formats.list = 'bullet';
    if (document.queryCommandState('insertOrderedList')) formats.list = 'ordered';
    
    // Update the state with what we've detected
    setCurrentFormat(prev => ({ ...prev, ...formats }));
  };
  
  const handleContentChange = () => {
    if (editorRef.current) {
      setContent(editorRef.current.innerHTML);
    }
  };
  
  const handleSave = () => {
    onSave(title, content);
  };

  // Initialize content with proper formatting when the component mounts
  useEffect(() => {
    if (editorRef.current) {
      // Set initial content formatting
      editorRef.current.innerHTML = initialContent;
      checkFormats();
    }
  }, [initialContent]);
  
  return (
    <div className={`flex flex-col w-full h-full ${inlineMode ? '' : 'max-h-full overflow-hidden'}`}>
      {!inlineMode && (
        <div className="mb-4">
          <Input 
            value={title} 
            onChange={(e) => setTitle(e.target.value)}
            className={`text-xl font-semibold ${detectTextDirection ? 'text-right' : 'text-left'}`}
            placeholder="Note Title"
            dir={detectTextDirection ? 'rtl' : 'ltr'}
          />
        </div>
      )}
      
      <div className="bg-white border rounded-md mb-4 sticky top-0 z-10">
        <div className="flex flex-wrap items-center gap-1 p-2 border-b">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.bold ? 'bg-gray-200' : ''}`}
                  onClick={handleBold}
                >
                  <Bold size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Bold</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.italic ? 'bg-gray-200' : ''}`}
                  onClick={handleItalic}
                >
                  <Italic size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Italic</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.underline ? 'bg-gray-200' : ''}`}
                  onClick={handleUnderline}
                >
                  <Underline size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Underline</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <div className="h-6 w-px bg-gray-300 mx-1"></div>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.align === 'left' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleAlign('left')}
                >
                  <AlignLeft size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Align Left</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.align === 'center' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleAlign('center')}
                >
                  <AlignCenter size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Align Center</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.align === 'right' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleAlign('right')}
                >
                  <AlignRight size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Align Right</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <div className="h-6 w-px bg-gray-300 mx-1"></div>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.heading === 'h1' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleHeading(currentFormat.heading === 'h1' ? null : 'h1')}
                >
                  <Heading1 size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Heading 1</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.heading === 'h2' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleHeading(currentFormat.heading === 'h2' ? null : 'h2')}
                >
                  <Heading2 size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Heading 2</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.quote ? 'bg-gray-200' : ''}`}
                  onClick={handleQuote}
                >
                  <TextQuote size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Quote</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <div className="h-6 w-px bg-gray-300 mx-1"></div>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.list === 'bullet' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleList(currentFormat.list === 'bullet' ? null : 'bullet')}
                >
                  <List size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Bullet List</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.list === 'ordered' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleList(currentFormat.list === 'ordered' ? null : 'ordered')}
                >
                  <ListOrdered size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Numbered List</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <div className="h-6 w-px bg-gray-300 mx-1"></div>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.size === 'small' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleSize('small')}
                >
                  <ArrowDownRight size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Small Text</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${currentFormat.size === 'large' ? 'bg-gray-200' : ''}`}
                  onClick={() => handleSize('large')}
                >
                  <ArrowUpRight size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Large Text</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 relative"
                  onClick={handleColor}
                >
                  <Paintbrush size={16} />
                  <div 
                    className="absolute bottom-1 right-1 w-2 h-2 rounded-full border border-gray-300" 
                    style={{ backgroundColor: currentFormat.color }}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Text Color</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <input 
            type="color" 
            ref={colorPickerRef} 
            className="hidden" 
            value={currentFormat.color}
            onChange={applyColor}
          />
        </div>
      </div>
      
      <div className={inlineMode ? 'flex-1 overflow-y-auto border border-gray-100 rounded-lg' : 'flex-1 overflow-y-auto'} 
           style={{ maxHeight: inlineMode ? 'auto' : 'calc(100vh - 280px)' }}>
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          className={`p-4 min-h-[300px] focus:outline-none prose max-w-none text-gray-700 ${
            detectTextDirection ? 'text-right' : 'text-left'
          }`}
          style={{ 
            direction: detectTextDirection ? 'rtl' : 'ltr',
            fontSize: '1rem',
            lineHeight: '1.5',
          }}
          onInput={handleContentChange}
          onBlur={handleContentChange}
          onKeyUp={(e) => {
            handleContentChange();
            checkFormats();
          }}
          onMouseUp={checkFormats}
        />
      </div>
      
      {!inlineMode && (
        <div className="flex justify-end space-x-2 mt-4 sticky bottom-0 bg-white p-2 border-t">
          <Button variant="outline" onClick={onCancel}>
            <X size={16} className="mr-2" />
            Cancel
          </Button>
          <Button onClick={handleSave}>
            <Check size={16} className="mr-2" />
            Save Changes
          </Button>
        </div>
      )}
    </div>
  );
};

export default TextEditor;
