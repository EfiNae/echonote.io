
import React, { useState, useEffect, useRef } from 'react';
import ReactQuill from 'react-quill';
import 'quill/dist/quill.snow.css';
import 'quill/dist/quill.bubble.css';

interface QuillEditorProps {
  content: string;
  isEditing: boolean;
  isRTL: boolean;
  onSave: (content: string) => void;
  onCancel: () => void;
}

const QuillEditor: React.FC<QuillEditorProps> = ({
  content,
  isEditing,
  isRTL,
  onSave,
  onCancel
}) => {
  const [editorContent, setEditorContent] = useState<string>(content);
  const quillRef = useRef<ReactQuill>(null);

  useEffect(() => {
    setEditorContent(content);
  }, [content]);

  const handleSave = () => {
    onSave(editorContent);
  };

  const modules = {
    toolbar: isEditing ? [
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'header': [1, 2, 3, false] }],
      ['clean']
    ] : false,
  };

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'list', 'bullet',
  ];

  // If not editing, render view-only content with the same styling
  if (!isEditing) {
    return (
      <div 
        className={`quill-content-view ${isRTL ? 'rtl' : 'ltr'}`}
        dir={isRTL ? 'rtl' : 'ltr'}
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  return (
    <div className={`quill-editor-container ${isRTL ? 'rtl' : 'ltr'}`}>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={editorContent}
        onChange={setEditorContent}
        modules={modules}
        formats={formats}
        placeholder="Write something..."
        style={{ direction: isRTL ? 'rtl' : 'ltr' }}
      />
      <div className="flex justify-end space-x-2 mt-4">
        <button 
          onClick={onCancel}
          className="px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
        >
          Cancel
        </button>
        <button 
          onClick={handleSave}
          className="px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700"
        >
          Save
        </button>
      </div>
    </div>
  );
};

export default QuillEditor;
