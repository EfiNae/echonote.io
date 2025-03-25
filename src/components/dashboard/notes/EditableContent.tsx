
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
  
  // Apply initial content on mount
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.innerHTML = initialContent || '<p><br></p>';
    }
  }, [initialContent]);
  
  const handleContentChange = () => {
    if (contentRef.current && onChange) {
      // Clean the content to remove any unnecessary wrapper divs
      // but preserve actual formatting (bold, italic, etc.)
      let content = contentRef.current.innerHTML;
      content = cleanContentForSaving(content);
      onChange(content);
    }
  };

  // Helper function to clean content before saving
  const cleanContentForSaving = (html: string): string => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.innerHTML;
  };

  const langAttribute = isRTL ? 'he' : 'en';

  return (
    <div className="relative">
      {/* Container with position: relative for toolbar positioning */}
      <div className="editable-content-container" style={{ position: 'relative' }}>
        {/* Text selection toolbar */}
        <TextSelectionToolbar containerRef={contentRef} />
        
        {/* Editable content */}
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
