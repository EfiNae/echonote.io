
import { formatSummary } from '@/utils/textFormatting';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Info } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";

interface SummaryDisplayProps {
  summary: string;
  isRTL: boolean;
}

const SummaryDisplay = ({ summary, isRTL }: SummaryDisplayProps) => {
  const { toast } = useToast();
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  
  useEffect(() => {
    // Enhanced detection for incomplete summaries
    const seemsTruncated = 
      summary.endsWith('...') || 
      summary.includes('[תקציר לא הושלם בהצלחה') ||
      // Check if summary ends with a section header without content
      /\*\*[\w\s]+\*\*\s*$/.test(summary) ||
      // Check for abrupt ending without proper closure
      (!summary.endsWith('.') && !summary.endsWith('!') && !summary.endsWith('?') && summary.length > 100);
    
    if (seemsTruncated) {
      console.log("Summary appears to be truncated:", {
        summaryLength: summary.length,
        lastFewChars: summary.slice(-20),
        endsWithPunctuation: summary.endsWith('.') || summary.endsWith('!') || summary.endsWith('?')
      });
      
      toast({
        title: "Summary may be incomplete",
        description: "The AI summary may be incomplete. Full transcript is still available below.",
        variant: "destructive"
      });
    }
    
    // Log summary details for debugging
    console.log("Summary details:", {
      length: summary.length,
      firstFewChars: summary.substring(0, 50),
      lastFewChars: summary.substring(summary.length - 50),
      sections: (summary.match(/\*\*[^*]+\*\*/g) || []).length
    });
  }, [summary, toast]);

  // Extract markdown headers for better formatting
  const extractHeaders = (text: string) => {
    const headerRegex = /^#+\s+(.+)$/gm;
    let matches = [];
    let match;
    
    while ((match = headerRegex.exec(text)) !== null) {
      matches.push({
        fullMatch: match[0],
        headerText: match[1],
        index: match.index
      });
    }
    
    return matches;
  };
  
  const headers = extractHeaders(summary);
  
  return (
    <div className={`mb-6`}>
      <div className="flex justify-between items-center mb-4">
        <h4 className={`text-sm font-medium text-gray-700 ${
          isRTL ? 'text-right' : 'text-left'
        }`}>AI Summary</h4>
        
        <button 
          onClick={() => setShowDebugInfo(!showDebugInfo)}
          className="text-xs text-gray-500 flex items-center"
        >
          <Info size={14} className="mr-1" />
          {showDebugInfo ? "Hide Details" : "Show Details"}
        </button>
      </div>
      
      {summary.includes('[תקציר לא הושלם בהצלחה') ? (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Summary generation encountered an error. Viewing the full transcript below.
          </AlertDescription>
        </Alert>
      ) : null}
      
      {showDebugInfo && (
        <Alert variant="default" className="mb-4 text-xs">
          <div className="space-y-1">
            <p>Summary length: {summary.length} characters</p>
            <p>Headers found: {headers.length}</p>
            <p>Sections: {(summary.match(/\*\*[^*]+\*\*/g) || []).length}</p>
            <p>Last 20 chars: "{summary.slice(-20)}"</p>
            <p>Ends properly: {(summary.endsWith('.') || summary.endsWith('!') || summary.endsWith('?')).toString()}</p>
          </div>
        </Alert>
      )}
      
      <Card className="overflow-hidden bg-white">
        <ScrollArea className="max-h-[600px]" type="always">
          <div className="p-6">
            <div 
              className={`prose prose-indigo max-w-none ${isRTL ? 'text-right' : 'text-left'}`}
              style={{
                lineHeight: '1.6',
                fontSize: '1rem',
                color: '#333',
              }}
              dangerouslySetInnerHTML={formatSummary(summary, isRTL)}
            />
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
};

export default SummaryDisplay;
