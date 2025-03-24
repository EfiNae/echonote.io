
import { useState, useEffect } from "react";
import { useTextDirection } from "@/hooks/useTextDirection";

interface EditableTitleProps {
  initialTitle: string;
  isRTL: boolean;
  onChange?: (title: string) => void;
  className?: string;
}

const EditableTitle = ({ initialTitle, isRTL, onChange, className = "" }: EditableTitleProps) => {
  const [title, setTitle] = useState(initialTitle);
  const titleRef = useTextDirection<HTMLHeadingElement>(initialTitle, isRTL);
  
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

  return (
    <div className={`font-semibold text-xl text-gray-800 ${className}`}>
      <h3
        ref={titleRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        className="outline-none focus:ring-1 focus:ring-primary/20 rounded-md w-full min-h-[1.5em]"
        dir="auto"
        onInput={handleInput}
        onBlur={handleInput}
        data-placeholder={title ? "" : "Enter a title..."}
        style={{
          minHeight: "1.5em", // Ensure clickable area when empty
        }}
      >
        {title}
      </h3>
    </div>
  );
};

export default EditableTitle;
