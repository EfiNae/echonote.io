
import { useRef } from 'react';
import { isRTL } from './dialog-utils';
import QuillEditor from './QuillEditor';

interface NoteSummaryProps {
  summary: string;
  isEditing: boolean;
  editedSummary?: string;
  summaryEditableRef?: React.RefObject<HTMLDivElement>;
  onSummaryChange?: () => void;
}

const NoteSummary = ({ 
  summary, 
  isEditing,
  editedSummary,
  summaryEditableRef,
  onSummaryChange
}: NoteSummaryProps) => {
  const isRtlSummary = isRTL(summary);
  
  // Process summary to ensure it's in proper HTML format for Quill
  const processedSummary = summary.replace(/####/g, '<h3>').replace(/##/g, '<h2>').replace(/•/g, '<li>');
  
  // Handle summary change from Quill editor
  const handleSummaryChange = (value: string) => {
    if (summaryEditableRef?.current) {
      summaryEditableRef.current.innerHTML = value;
    }
    onSummaryChange?.();
  };

  return (
    <div className="bg-gray-50 p-6 rounded-lg mb-6">
      <h4 className="text-sm font-medium text-gray-700 mb-4">AI Summary</h4>
      
      {isEditing ? (
        <div ref={summaryEditableRef} className="hidden">
          {/* This hidden div stores the HTML content for the parent component to access */}
        </div>
      ) : null}
      
      <QuillEditor
        value={isEditing ? (editedSummary || summary) : summary}
        onChange={handleSummaryChange}
        readOnly={!isEditing}
        isRTL={isRtlSummary}
        minHeight="150px"
      />
    </div>
  );
};

export default NoteSummary;
