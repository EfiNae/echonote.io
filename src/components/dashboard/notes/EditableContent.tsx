
import { useState, useRef, useEffect, useCallback } from "react";
import { debounce } from "lodash";

interface EditableContentProps {
  initialContent: string;
  isRTL: boolean;
  onChange?: (content: string) => void;
}

const EditableContent = ({ initialContent, isRTL, onChange }: EditableContentProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  
  // Apply initial content on mount and when it changes
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.innerHTML = initialContent || '<p><br></p>';
      
      // Apply RTL-specific settings directly to the DOM element
      if (isRTL) {
        contentRef.current.dir = "rtl";
        contentRef.current.setAttribute("lang", "he");
        contentRef.current.classList.add("rtl-summary");
      } else {
        contentRef.current.dir = "ltr";
        contentRef.current.setAttribute("lang", "en");
        contentRef.current.classList.remove("rtl-summary");
      }
    }
  }, [initialContent, isRTL]);
  
  // Debounced content change function - only triggers save after user stops typing
  const debouncedContentChange = useCallback(
    debounce((content: string) => {
      if (onChange) {
        onChange(content);
      }
    }, 1000), // 1 second debounce delay
    [onChange]
  );
  
  const handleContentChange = () => {
    if (contentRef.current) {
      // Clean the content to remove any unnecessary wrapper divs
      // but preserve actual formatting (bold, italic, etc.)
      let content = contentRef.current.innerHTML;
      content = cleanContentForSaving(content);
      
      // Call the debounced function instead of direct onChange
      debouncedContentChange(content);
    }
  };

  // Helper function to clean content before saving
  const cleanContentForSaving = (html: string): string => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.innerHTML;
  };

  // Clean up the debounce function on unmount
  useEffect(() => {
    return () => {
      debouncedContentChange.cancel();
    };
  }, [debouncedContentChange]);

  const langAttribute = isRTL ? 'he' : 'en';

  return (
    <div className="relative w-full">
      <div
        ref={contentRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        className={`prose prose-indigo max-w-none outline-none focus:ring-1 focus:ring-primary/20 rounded-md p-1 ${
          isRTL ? 'editable-rtl rtl-summary' : ''
        }`}
        dir={isRTL ? "rtl" : "ltr"}
        lang={langAttribute}
        onInput={handleContentChange}
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
      />
    </div>
  );
};

export default EditableContent;
