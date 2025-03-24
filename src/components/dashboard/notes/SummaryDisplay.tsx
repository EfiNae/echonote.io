
import { formatSummary } from '@/utils/textFormatting';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

interface SummaryDisplayProps {
  summary: string;
  isRTL: boolean;
}

const SummaryDisplay = ({ summary, isRTL }: SummaryDisplayProps) => {
  const { toast } = useToast();
  
  useEffect(() => {
    // Check if summary appears truncated
    if (summary.endsWith('...') || summary.includes('[תקציר לא הושלם בהצלחה')) {
      toast({
        title: "Summary may be incomplete",
        description: "The AI summary may be incomplete. Full transcript is still available below.",
        variant: "destructive"
      });
    }
  }, [summary, toast]);

  return (
    <div className={`bg-gray-50 p-6 rounded-lg mb-6`}>
      <h4 className={`text-sm font-medium text-gray-700 mb-4 ${
        isRTL ? 'text-right' : 'text-left'
      }`}>AI Summary</h4>
      
      {summary.includes('[תקציר לא הושלם בהצלחה') ? (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Summary generation encountered an error. Viewing the full transcript below.
          </AlertDescription>
        </Alert>
      ) : null}
      
      <ScrollArea className="max-h-[500px]">
        <div 
          className="prose max-w-none text-gray-600"
          dangerouslySetInnerHTML={formatSummary(summary, isRTL)}
        />
      </ScrollArea>
    </div>
  );
};

export default SummaryDisplay;
