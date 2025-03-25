
import { Bold, Italic, Underline } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface TextSelectionToolbarProps {
  containerRef: React.RefObject<HTMLElement>;
}

export const TextSelectionToolbar = ({ containerRef }: TextSelectionToolbarProps) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const toolbarRef = useRef<HTMLDivElement>(null);

  const updateToolbarPosition = () => {
    const selection = window.getSelection();
    
    // Hide toolbar if no selection
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setVisible(false);
      return;
    }

    // Check if there's actual text selected
    const selectedText = selection.toString().trim();
    if (selectedText === '') {
      setVisible(false);
      return;
    }

    // Check if selection is within our container
    if (!containerRef.current) {
      setVisible(false);
      return;
    }

    let node = selection.anchorNode;
    let isWithinContainer = false;
    
    while (node) {
      if (node === containerRef.current || containerRef.current.contains(node)) {
        isWithinContainer = true;
        break;
      }
      node = node.parentNode;
    }

    if (!isWithinContainer) {
      setVisible(false);
      return;
    }

    // Get selection position
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    // Calculate position (below the selection, centered)
    const top = rect.bottom + 10; // 10px below selection
    const left = rect.left + (rect.width / 2);
    
    setPosition({ top, left });
    setVisible(true);
  };

  useEffect(() => {
    // Set up event listeners
    const handleSelectionChange = () => {
      updateToolbarPosition();
    };

    // Hide toolbar when clicking outside
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setVisible(false);
      }
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("mouseup", handleSelectionChange);
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", updateToolbarPosition, { passive: true });
    window.addEventListener("resize", updateToolbarPosition);
    
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("mouseup", handleSelectionChange);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", updateToolbarPosition);
      window.removeEventListener("resize", updateToolbarPosition);
    };
  }, [containerRef]);

  const applyBold = () => {
    document.execCommand("bold", false);
  };

  const applyItalic = () => {
    document.execCommand("italic", false);
  };

  const applyUnderline = () => {
    document.execCommand("underline", false);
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
        onClick={applyBold}
        aria-label="Bold"
      >
        <Bold size={16} />
      </button>
      <button 
        className="format-button" 
        onClick={applyItalic}
        aria-label="Italic"
      >
        <Italic size={16} />
      </button>
      <button 
        className="format-button" 
        onClick={applyUnderline}
        aria-label="Underline"
      >
        <Underline size={16} />
      </button>
    </div>
  );
};
