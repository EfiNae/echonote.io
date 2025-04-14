
import { useState, useEffect, useRef } from "react";
import { cleanTitleText } from "@/utils/titleFormatting";

interface EditableTitleProps {
  initialTitle: string;
  isRTL: boolean;
  onChange?: (title: string) => void;
  className?: string;
}

const EditableTitle = ({ initialTitle, isRTL, onChange, className = "" }: EditableTitleProps) => {
  // Clean the title first to ensure no markdown or "Title:" prefix is displayed
  const cleanTitle = initialTitle ? cleanTitleText(initialTitle) : '';
  const [title, setTitle] = useState(cleanTitle);
  const titleRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    // Clean the title when it changes
    const cleanedTitle = cleanTitleText(initialTitle);
    setTitle(cleanedTitle);
    
    // Update the DOM content when initialTitle changes
    if (titleRef.current) {
      titleRef.current.textContent = cleanedTitle;
    }
  }, [initialTitle]);

  const handleInput = () => {
    if (titleRef.current && onChange) {
      const newTitle = titleRef.current.textContent || '';
      setTitle(newTitle);
      onChange(newTitle);
    }
  };

  // Ensure focus works even when empty
  const ensureFocusable = () => {
    if (titleRef.current && !titleRef.current.textContent?.trim()) {
      // Set minimum height to ensure clickability when empty
      titleRef.current.style.minHeight = '1.5em';
    }
  };

  return (
    <div className={`font-bold text-4xl text-foreground mb-1 ${className}`}>
      <div
        ref={titleRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        className="outline-none focus:ring-0 w-full min-h-[1.5em] title-editable"
        dir="auto"
        onInput={handleInput}
        onBlur={handleInput}
        onFocus={ensureFocusable}
        data-placeholder={title ? "" : "Enter a title..."}
        style={{ outline: "none" }}
      >
        {title}
      </div>
    </div>
  );
};

export default EditableTitle;
