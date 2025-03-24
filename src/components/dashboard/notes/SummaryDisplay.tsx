
import { formatSummary } from '@/utils/textFormatting';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

interface SummaryDisplayProps {
  summary: string;
  isRTL: boolean;
}

const SummaryDisplay = ({ summary, isRTL }: SummaryDisplayProps) => {
  return (
    <div className={`bg-gray-50 p-6 rounded-lg mb-6`}>
      <h4 className={`text-sm font-medium text-gray-700 mb-4 ${
        isRTL ? 'text-right' : 'text-left'
      }`}>AI Summary</h4>
      
      <div 
        className="prose max-w-none text-gray-600"
        dangerouslySetInnerHTML={formatSummary(summary, isRTL)}
      />
    </div>
  );
};

export default SummaryDisplay;
