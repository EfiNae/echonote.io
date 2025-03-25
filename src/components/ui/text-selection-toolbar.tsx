
import { Bold, Italic, Underline } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface TextSelectionToolbarProps {
  editorRef: React.RefObject<HTMLElement>;
  containerRef: React.RefObject<HTMLElement>;
}

export const TextSelectionToolbar = ({ editorRef, containerRef }: TextSelectionToolbarProps) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const toolbarRef = useRef<HTMLDivElement>(null);

  const updateToolbarPosition = () => {
    const selection = window.getSelection();
    
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setVisible(false);
      return;
    }

    const selectedText = selection.toString().trim();
    if (!selectedText) {
      setVisible(false);
      return;
    }

    // Check if selection is within editor
    if (!editorRef.current) {
      setVisible(false);
      return;
    }

    // Check if selection is within our editor
    const range = selection.getRangeAt(0);
    const selectionNode = range.commonAncestorContainer;
    
    let isWithinEditor = false;
    let node: Node | null = selectionNode;
    
    while (node) {
      if (node === editorRef.current) {
        isWithinEditor = true;
        break;
      }
      node = node.parentNode;
    }

    if (!isWithinEditor) {
      setVisible(false);
      return;
    }

    // Get selection coordinates
    const rect = range.getBoundingClientRect();
    
    if (!rect || rect.width === 0) {
      setVisible(false);
      return;
    }
    
    // Get container coordinates
    if (!containerRef.current) {
      setVisible(false);
      return;
    }
    
    const containerRect = containerRef.current.getBoundingClientRect();
    
    // Calculate position relative to the container
    const top = rect.bottom - containerRect.top;
    const left = rect.left + (rect.width / 2) - containerRect.left;
    
    setPosition({ top, left });
    setVisible(true);
  };

  useEffect(() => {
    const handleSelectionChange = () => {
      updateToolbarPosition();
    };
    
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setVisible(false);
      }
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("mouseup", handleSelectionChange);
    document.addEventListener("mousedown", handleClickOutside);
    
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("mouseup", handleSelectionChange);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [containerRef, editorRef]);

  const applyFormatting = (format: string) => {
    document.execCommand(format, false);
    
    // Refocus the editor
    if (editorRef.current) {
      editorRef.current.focus();
    }
    
    // Update toolbar position after formatting
    setTimeout(updateToolbarPosition, 10);
  };

  if (!visible) {
    return null;
  }

  return (
    <div 
      ref={toolbarRef}
      className="text-toolbar"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
    >
      <button 
        className="format-button" 
        onClick={() => applyFormatting('bold')}
        aria-label="Bold"
      >
        <Bold size={16} />
      </button>
      <button 
        className="format-button" 
        onClick={() => applyFormatting('italic')}
        aria-label="Italic"
      >
        <Italic size={16} />
      </button>
      <button 
        className="format-button" 
        onClick={() => applyFormatting('underline')}
        aria-label="Underline"
      >
        <Underline size={16} />
      </button>
    </div>
  );
};
