
import { Bold, Italic } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface TextSelectionToolbarProps {
  containerRef: React.RefObject<HTMLElement>;
}

export const TextSelectionToolbar = ({ containerRef }: TextSelectionToolbarProps) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Handle selection change and position toolbar
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      
      // Only show toolbar if there's text selected
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        setVisible(false);
        return;
      }

      // Make sure the selection has actual content
      const selectedText = selection.toString().trim();
      if (selectedText === '') {
        setVisible(false);
        return;
      }

      // Check if selection is within our container
      let node = selection.anchorNode;
      let isWithinContainer = false;
      
      while (node) {
        if (node === container) {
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
      
      // Position the toolbar below the selection
      setPosition({
        top: rect.bottom + 8, // Position directly below selection with 8px offset
        left: rect.left + (rect.width / 2) // Center horizontally
      });
      
      setVisible(true);
    };

    // Hide toolbar when clicking outside or on deselection
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setVisible(false);
      }
    };

    // Handle window scroll to reposition toolbar
    const handleScroll = () => {
      if (visible) {
        handleSelectionChange();
      }
    };

    // Run on mount to clear any lingering toolbar
    setVisible(false);

    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, { passive: true });
    
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [containerRef, visible]);

  const applyBold = () => {
    document.execCommand("bold", false);
  };

  const applyItalic = () => {
    document.execCommand("italic", false);
  };

  return (
    <div 
      ref={toolbarRef}
      className={`text-selection-toolbar ${visible ? 'visible' : ''}`}
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        transform: `translateX(-50%) ${visible ? 'translateY(0)' : 'translateY(8px)'}` // Center horizontally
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
    </div>
  );
};
