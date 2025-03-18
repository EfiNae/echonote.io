
import { formatSummary, isRTL } from './dialog-utils';

interface NoteSummaryProps {
  summary: string;
  isEditing?: boolean; // Mark as optional with a default value
}

const NoteSummary = ({ summary, isEditing = false }: NoteSummaryProps) => {
  const isRtlSummary = isRTL(summary);

  return (
    <div className={`bg-gray-50 p-6 rounded-lg mb-6 ${
      isRtlSummary ? 'text-right' : 'text-left'
    }`}>
      <h4 className="text-sm font-medium text-gray-700 mb-4">AI Summary</h4>
      <div 
        className="prose max-w-none text-gray-600"
        dangerouslySetInnerHTML={formatSummary(summary)}
      />
    </div>
  );
};

export default NoteSummary;
