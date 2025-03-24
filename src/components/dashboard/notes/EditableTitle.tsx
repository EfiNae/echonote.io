
import { useState, useRef, useEffect } from "react";

interface EditableTitleProps {
  initialTitle: string;
  isRTL: boolean;
  onChange?: (title: string) => void;
  className?: string;
}

const EditableTitle = ({ initialTitle, isRTL, onChange, className = "" }: EditableTitleProps) => {
  const [title, setTitle] = useState(initialTitle);
  const titleRef = useRef<HTMLHeadingElement>(null);
  
  useEffect(() => {
    setTitle(initialTitle);
  }, [initialTitle]);

  const handleInput = () => {
    if (titleRef.current && onChange) {
      const newTitle = titleRef.current.innerText;
      setTitle(newTitle);
      onChange(newTitle);
    }
  };

  // Ensure we have a placeholder effect for empty titles
  const placeholderText = title ? "" : "Enter a title...";
  const placeholderClass = title ? "" : "text-gray-400";

  return (
    <div className={`font-semibold text-xl text-gray-800 ${className}`}>
      <h3
        ref={titleRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        className={`outline-none focus:ring-1 focus:ring-primary/20 rounded-md w-full min-h-[1.5em] ${placeholderClass}`}
        dir="auto"
        onInput={handleInput}
        onBlur={handleInput}
        data-placeholder={placeholderText}
      >
        {title}
      </h3>
    </div>
  );
};

export default EditableTitle;
