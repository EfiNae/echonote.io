
import { useState, useEffect, useRef } from "react";

interface EditableTitleProps {
  initialTitle: string;
  isRTL: boolean;
  onChange?: (title: string) => void;
  className?: string;
}

const EditableTitle = ({ initialTitle, isRTL, onChange, className = "" }: EditableTitleProps) => {
  // Strip markdown formatting from title
  const cleanTitle = (text: string) => {
    return text
      .replace(/\*\*([^*]+?):\*\*/g, '$1:') // Remove **Text:** formatting
      .replace(/\*\*([^*]+?)\*\*/g, '$1')   // Remove **Text** formatting
      .trim();
  };

  const [title, setTitle] = useState(cleanTitle(initialTitle));
  const titleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cleaned = cleanTitle(initialTitle);
    setTitle(cleaned);

    // Update the DOM content when initialTitle changes
    if (titleRef.current) {
      titleRef.current.textContent = cleaned;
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
    <div className={`font-display font-bold text-4xl text-foreground mb-1 ${className}`}>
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
        {cleanTitle(initialTitle)}
      </div>
    </div>
  );
};

export default EditableTitle;
