
import { useState, useRef } from "react";
import { TextSelectionToolbar } from "@/components/ui/text-selection-toolbar";

interface EditableContentProps {
  initialContent: string;
  isRTL: boolean;
  onChange?: (content: string) => void;
}

const EditableContent = ({ initialContent, isRTL, onChange }: EditableContentProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  
  const handleContentChange = () => {
    if (contentRef.current && onChange) {
      // Get only the text content, not the HTML
      const textContent = contentRef.current.innerText;
      onChange(textContent);
    }
  };

  // Generate language attribute for proper rendering
  const langAttribute = isRTL ? 'he' : 'en';

  return (
    <div className="relative">
      {/* Text selection toolbar */}
      <TextSelectionToolbar containerRef={contentRef} />
      
      {/* Editable content */}
      <div
        ref={contentRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        className={`prose prose-indigo max-w-none outline-none focus:ring-1 focus:ring-primary/20 rounded-md p-1 ${
          isRTL ? 'rtl-content' : ''
        }`}
        dir={isRTL ? 'rtl' : 'ltr'}
        lang={langAttribute}
        style={{
          direction: isRTL ? 'rtl' : 'ltr',
          textAlign: isRTL ? 'right' : 'left',
          unicodeBidi: isRTL ? 'plaintext' : 'normal'
        }}
        dangerouslySetInnerHTML={{ __html: initialContent }}
        onInput={handleContentChange}
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
      />
    </div>
  );
};

export default EditableContent;
