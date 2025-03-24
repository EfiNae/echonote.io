
import { Bold, Italic, Underline, Link, Code } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface TextSelectionToolbarProps {
  containerRef: React.RefObject<HTMLElement>;
}

export const TextSelectionToolbar = ({ containerRef }: TextSelectionToolbarProps) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const toolbarRef = useRef<HTMLDivElement>(null);

  // Update toolbar position based on current selection
  const updateToolbarPosition = () => {
    const selection = window.getSelection();
    
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setVisible(false);
      return;
    }

    const selectedText = selection.toString().trim();
    if (selectedText === '') {
      setVisible(false);
      return;
    }

    // Check if selection is within our container
    let node = selection.anchorNode;
    let isWithinContainer = false;
    
    while (node) {
      if (node === containerRef.current) {
        isWithinContainer = true;
        break;
      }
      if (containerRef.current && containerRef.current.contains(node)) {
        isWithinContainer = true;
        break;
      }
      node = node.parentNode;
    }

    if (!isWithinContainer) {
      setVisible(false);
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    // Only show if we have actual selection with dimensions
    if (rect.width === 0 && rect.height === 0) {
      setVisible(false);
      return;
    }
    
    // Position the toolbar DIRECTLY BELOW the selection (important!)
    // Add a small offset to the bottom of the selection
    const offsetY = 10; // 10px below the selection
    const top = rect.bottom + window.scrollY + offsetY;
    const left = rect.left + (rect.width / 2) + window.scrollX;
    
    // Log position values for debugging
    console.log('Selection rect:', { 
      top: rect.top, 
      bottom: rect.bottom, 
      left: rect.left, 
      width: rect.width,
      calculatedTop: top,
      calculatedLeft: left 
    });
    
    setPosition({ top, left });
    setVisible(true);
  };

  useEffect(() => {
    // Initial check for any existing selection when component mounts
    updateToolbarPosition();

    // Event listeners for selection changes and user interactions
    const handleSelectionChange = () => {
      updateToolbarPosition();
    };

    // Hide toolbar when clicking outside
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setVisible(false);
      }
    };

    // Listen for selection changes, mouse actions, scroll and resize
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
    return null; // Don't render anything if not visible
  }

  return (
    <div 
      ref={toolbarRef}
      className="text-selection-toolbar"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        transform: `translateX(-50%)`, // Center horizontally
      }}
    >
      <button 
        className="format-button" 
        onClick={applyBold}
        aria-label="Bold"
      >
        <Bold size={14} />
      </button>
      <button 
        className="format-button" 
        onClick={applyItalic}
        aria-label="Italic"
      >
        <Italic size={14} />
      </button>
      <button 
        className="format-button" 
        onClick={applyUnderline}
        aria-label="Underline"
      >
        <Underline size={14} />
      </button>
    </div>
  );
};
