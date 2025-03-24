
import { formatSummary } from '@/utils/textFormatting';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

interface SummaryDisplayProps {
  summary: string;
  isRTL: boolean;
}

const SummaryDisplay = ({ summary, isRTL }: SummaryDisplayProps) => {
  // Check if summary contains truncation notice
  const isTruncated = summary.includes("**Note: This summary may be incomplete");
  
  // Remove the truncation notice from the displayed summary (it will be shown separately)
  let displaySummary = summary;
  if (isTruncated) {
    displaySummary = summary.replace(/\n\n\*\*Note: This summary may be incomplete.*\*\*/, '');
  }
  
  return (
    <div className={`bg-gray-50 p-6 rounded-lg mb-6`}>
      <h4 className={`text-sm font-medium text-gray-700 mb-4 ${
        isRTL ? 'text-right' : 'text-left'
      }`}>AI Summary</h4>
      
      {isTruncated && (
        <Alert variant="warning" className="mb-4 bg-amber-50 border-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className={`text-amber-800 ${isRTL ? 'text-right' : 'text-left'}`}>
            {isRTL ? 
              'סיכום זה עשוי להיות חלקי בשל אורך התוכן המקורי.' : 
              'This summary may be incomplete due to the length of the original content.'}
          </AlertDescription>
        </Alert>
      )}
      
      <div 
        className="prose max-w-none text-gray-600"
        dangerouslySetInnerHTML={formatSummary(displaySummary, isRTL)}
      />
    </div>
  );
};

export default SummaryDisplay;
