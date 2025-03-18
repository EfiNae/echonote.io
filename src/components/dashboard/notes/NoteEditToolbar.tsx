import React, { useState } from 'react';
import { 
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, 
  Heading1, Heading2, TextQuote, List, ListOrdered, 
  ArrowUpRight, ArrowDownRight, Paintbrush, Undo, Redo
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Define AlignType outside of the component to use it in props
type AlignType = 'left' | 'center' | 'right';

interface NoteEditToolbarProps {
  executeCommand: (command: string, value?: string) => void;
  isRTL?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

const NoteEditToolbar: React.FC<NoteEditToolbarProps> = ({ 
  executeCommand,
  isRTL = false,
  onUndo,
  onRedo
}) => {
  const [currentFormat, setCurrentFormat] = useState({
    bold: false,
    italic: false,
    underline: false,
    align: isRTL ? 'right' as AlignType : 'left' as AlignType,
    heading: null as null | 'h1' | 'h2',
    quote: false,
    list: null as null | 'bullet' | 'ordered',
    color: '#000000'
  });
  
  const checkFormats = () => {
    const formats: Partial<typeof currentFormat> = {};
    formats.bold = document.queryCommandState('bold');
    formats.italic = document.queryCommandState('italic');
    formats.underline = document.queryCommandState('underline');
    
    // Check alignment
    if (document.queryCommandState('justifyLeft')) formats.align = 'left' as AlignType;
    if (document.queryCommandState('justifyCenter')) formats.align = 'center' as AlignType;
    if (document.queryCommandState('justifyRight')) formats.align = 'right' as AlignType;
    
    // Check if current selection has a list
    if (document.queryCommandState('insertUnorderedList')) formats.list = 'bullet';
    if (document.queryCommandState('insertOrderedList')) formats.list = 'ordered';
    
    // Update the state with what we've detected
    setCurrentFormat(prev => ({ ...prev, ...formats }));
  };
  
  const handleCommand = (command: string, value?: string) => {
    executeCommand(command, value);
    // Check current format state
    checkFormats();
  };
  
  const handleBold = () => {
    handleCommand('bold');
    setCurrentFormat(prev => ({ ...prev, bold: !prev.bold }));
  };
  
  const handleItalic = () => {
    handleCommand('italic');
    setCurrentFormat(prev => ({ ...prev, italic: !prev.italic }));
  };
  
  const handleUnderline = () => {
    handleCommand('underline');
    setCurrentFormat(prev => ({ ...prev, underline: !prev.underline }));
  };
  
  const handleAlign = (align: AlignType) => {
    const alignCommand = align === 'left' ? 'justifyLeft' : align === 'center' ? 'justifyCenter' : 'justifyRight';
    handleCommand(alignCommand);
    setCurrentFormat(prev => ({ ...prev, align }));
  };
  
  const handleHeading = (headingType: 'h1' | 'h2' | null) => {
    if (headingType) {
      handleCommand('formatBlock', `<${headingType}>`);
    } else {
      handleCommand('formatBlock', '<p>');
    }
    setCurrentFormat(prev => ({ ...prev, heading: headingType }));
  };
  
  const handleQuote = () => {
    handleCommand('formatBlock', '<blockquote>');
    setCurrentFormat(prev => ({ ...prev, quote: !prev.quote }));
  };
  
  const handleList = (listType: 'bullet' | 'ordered' | null) => {
    if (listType === 'bullet') {
      handleCommand('insertUnorderedList');
    } else if (listType === 'ordered') {
      handleCommand('insertOrderedList');
    }
    setCurrentFormat(prev => ({ ...prev, list: listType }));
  };
  
  return (
    <div className="bg-white border rounded-md mb-4 sticky top-0 z-10 shadow-sm">
      <div className="flex flex-wrap items-center gap-1 p-2">
        {/* Undo/Redo Buttons */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onUndo}
                disabled={!onUndo}
              >
                <Undo size={16} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>Undo</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onRedo}
                disabled={!onRedo}
              >
                <Redo size={16} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>Redo</p>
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
      </div>
    </div>
  );
};

export default NoteEditToolbar;
