
import { useState, useRef, useEffect } from "react";
import { TextSelectionToolbar } from "@/components/ui/text-selection-toolbar";

interface EditableContentProps {
  initialContent: string;
  isRTL: boolean;
  onChange?: (content: string) => void;
}

const EditableContent = ({ initialContent, isRTL, onChange }: EditableContentProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  
  // Apply initial content properly once on mount
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.innerHTML = initialContent || '<p><br></p>'; // Ensure there's always editable content
    }
  }, [initialContent]);
  
  const handleContentChange = () => {
    if (contentRef.current && onChange) {
      // We need to preserve the HTML formatting but remove any outer container divs
      // This prevents all text from becoming bold when editing
      let content = contentRef.current.innerHTML;
      
      // Clean the content to remove any unnecessary wrapper divs
      // but preserve actual formatting (bold, italic, etc.)
      content = cleanContentForSaving(content);
      
      onChange(content);
    }
  };

  // Helper function to clean content before saving
  const cleanContentForSaving = (html: string): string => {
    // Remove the outer container div if present, but keep inner formatting
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    // Return the inner HTML without the root container
    return tempDiv.innerHTML;
  };

  // Generate language attribute for proper rendering
  const langAttribute = isRTL ? 'he' : 'en';

  return (
    <div className="relative">
      {/* The editable content area needs to be position:relative for toolbar positioning */}
      <div 
        className="relative"
        style={{ position: 'relative' }}
      >
        {/* Text selection toolbar with container reference for proper positioning */}
        <TextSelectionToolbar containerRef={contentRef} />
        
        {/* Editable content with proper RTL/LTR handling */}
        <div
          ref={contentRef}
          contentEditable={true}
          suppressContentEditableWarning={true}
          className={`prose prose-indigo max-w-none outline-none focus:ring-1 focus:ring-primary/20 rounded-md p-1 ${
            isRTL ? 'editable-rtl' : ''
          }`}
          dir="auto"
          lang={langAttribute}
          onInput={handleContentChange}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
        />
      </div>
    </div>
  );
};

export default EditableContent;
