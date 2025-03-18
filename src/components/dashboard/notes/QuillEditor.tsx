
import React, { useEffect, useState, useRef } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import 'react-quill/dist/quill.bubble.css';

interface QuillEditorProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  isRTL?: boolean;
  minHeight?: string;
}

const QuillEditor: React.FC<QuillEditorProps> = ({
  value,
  onChange,
  readOnly = false,
  placeholder = '',
  isRTL = false,
  minHeight = '150px'
}) => {
  const [editorValue, setEditorValue] = useState(value);
  const quillRef = useRef<ReactQuill | null>(null);

  // Formats supported by the editor
  const formats = [
    'header', 'bold', 'italic', 'underline', 'strike', 'blockquote',
    'list', 'bullet', 'indent', 'link', 'direction', 'align',
    'color', 'background', 'font', 'size'
  ];

  // Custom modules/toolbar configuration
  const modules = {
    toolbar: readOnly ? false : [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike', 'blockquote'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'direction': isRTL ? 'rtl' : 'ltr' }],
      [{ 'align': [] }],
      ['clean']
    ],
    clipboard: {
      matchVisual: false // Prevents unwanted formatting from pasted content
    }
  };

  // When value prop changes, update the editor
  useEffect(() => {
    if (value !== editorValue) {
      setEditorValue(value);
    }
  }, [value]);

  // Handle editor change
  const handleChange = (content: string) => {
    setEditorValue(content);
    onChange(content);
  };

  // Set up Quill with RTL if needed
  useEffect(() => {
    if (quillRef.current && isRTL) {
      const editor = quillRef.current.getEditor();
      editor.format('direction', 'rtl');
      editor.format('align', 'right');
    }
  }, [isRTL, quillRef.current]);

  return (
    <div className={`quill-editor-container ${readOnly ? 'quill-view-only' : ''}`}>
      <ReactQuill
        ref={quillRef}
        theme={readOnly ? 'bubble' : 'snow'}
        value={editorValue}
        onChange={handleChange}
        readOnly={readOnly}
        formats={formats}
        modules={modules}
        placeholder={placeholder}
        style={{
          direction: isRTL ? 'rtl' : 'ltr',
          minHeight: minHeight,
        }}
      />
    </div>
  );
};

export default QuillEditor;
