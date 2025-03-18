
import { useRef } from 'react';
import { formatSummary, isRTL } from './dialog-utils';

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
  const formattedSummary = formatSummary(summary);

  return (
    <div className={`bg-gray-50 p-6 rounded-lg mb-6 ${
      isRtlSummary ? 'text-right' : 'text-left'
    }`}>
      <h4 className="text-sm font-medium text-gray-700 mb-4">AI Summary</h4>
      
      {isEditing ? (
        <div 
          ref={summaryEditableRef}
          contentEditable={true}
          suppressContentEditableWarning={true}
          className="prose max-w-none p-2 text-gray-600"
          dir={isRtlSummary ? 'rtl' : 'ltr'}
          dangerouslySetInnerHTML={{ __html: editedSummary || formattedSummary }}
          onInput={onSummaryChange}
          onBlur={onSummaryChange}
          onKeyUp={onSummaryChange}
          style={{ 
            outline: 'none',
            textAlign: isRtlSummary ? 'right' : 'left',
          }}
        />
      ) : (
        <div 
          className="prose max-w-none text-gray-600"
          dir={isRtlSummary ? 'rtl' : 'ltr'}
          dangerouslySetInnerHTML={{ __html: formattedSummary }}
          style={{ 
            textAlign: isRtlSummary ? 'right' : 'left',
          }}
        />
      )}
    </div>
  );
};

export default NoteSummary;
