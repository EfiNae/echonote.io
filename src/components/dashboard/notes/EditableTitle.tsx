
import { useState, useEffect, useRef } from "react";

interface EditableTitleProps {
  initialTitle: string;
  isRTL: boolean;
  onChange?: (title: string) => void;
  className?: string;
}

const EditableTitle = ({ initialTitle, isRTL, onChange, className = "" }: EditableTitleProps) => {
  const [title, setTitle] = useState(initialTitle);
  const titleRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    setTitle(initialTitle);
    
    // Update the DOM content when initialTitle changes
    if (titleRef.current) {
      titleRef.current.textContent = initialTitle;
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
    <div className={`font-semibold text-xl text-gray-800 ${className}`}>
      <div
        ref={titleRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        className="outline-none focus:ring-1 focus:ring-indigo-200 rounded-md w-full min-h-[1.5em] title-editable py-1 px-2 transition-all hover:bg-gray-50 focus:bg-gray-50"
        dir="auto"
        onInput={handleInput}
        onBlur={handleInput}
        onFocus={ensureFocusable}
        data-placeholder={title ? "" : "Enter a title..."}
      >
        {initialTitle}
      </div>
    </div>
  );
};

export default EditableTitle;
