
import { useRef } from 'react';
import { isRTL } from './dialog-utils';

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

  return (
    <div className={`bg-gray-50 p-6 rounded-lg mb-6 ${
      isRtlSummary ? 'text-right' : 'text-left'
    }`}>
      <h4 className="text-sm font-medium text-gray-700 mb-4">AI Summary</h4>
      
      <div 
        ref={summaryEditableRef}
        contentEditable={isEditing}
        suppressContentEditableWarning={true}
        className="prose max-w-none text-gray-600"
        dir={isRtlSummary ? 'rtl' : 'ltr'}
        dangerouslySetInnerHTML={{ __html: editedSummary || summary }}
        onInput={isEditing ? onSummaryChange : undefined}
        onBlur={isEditing ? onSummaryChange : undefined}
        onKeyUp={isEditing ? onSummaryChange : undefined}
        style={{ outline: isEditing ? 'none' : 'none' }}
      />
    </div>
  );
};

export default NoteSummary;
