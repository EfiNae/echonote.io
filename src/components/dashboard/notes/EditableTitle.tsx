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

  // The outer wrapper respects the overall layout
  return (
    <h3
      ref={titleRef}
      contentEditable={true}
      suppressContentEditableWarning={true}
      className={`font-semibold text-xl text-gray-800 outline-none focus:ring-1 focus:ring-primary/20 rounded-md ${
        isRTL ? 'text-right' : 'text-left'
      } ${className}`}
      // Critical fix: Always use dir="auto" for proper bidirectional text handling
      dir="auto"
      /* Use auto detection instead of forcing RTL/LTR */
      // Remove any inline style that might interfere with auto text direction
      // Only keep minimal styling that doesn't affect text direction
      style={{
        /* Keep styling minimal and let browser handle bidirectional text */
        textAlign: isRTL ? 'right' : 'left'
      }}
      lang={isRTL ? 'he' : 'en'}
      onInput={handleInput}
      onBlur={handleInput}
    >
      {title}
    </h3>
  );
};

export default EditableTitle;
