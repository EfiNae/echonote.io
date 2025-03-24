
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
      
      // Only show toolbar if there's text selected within our container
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
      
      // Position the toolbar directly below the selection, more like the ChatGPT Canvas example
      setPosition({
        top: rect.bottom + window.scrollY, // Position directly below selection
        left: rect.left + window.scrollX + (rect.width / 2) // Center horizontally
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
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          
          setPosition({
            top: rect.bottom + window.scrollY,
            left: rect.left + window.scrollX + (rect.width / 2)
          });
        }
      }
    };

    // Listen for both mouseup and selectionchange, as they happen in different scenarios
    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("mouseup", handleSelectionChange);
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleSelectionChange);
    
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("mouseup", handleSelectionChange);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleSelectionChange);
    };
  }, [containerRef, visible]);

  const applyBold = () => {
    document.execCommand("bold", false);
  };

  const applyItalic = () => {
    document.execCommand("italic", false);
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
    </div>
  );
};
