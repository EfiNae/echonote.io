
import { formatSummary } from '@/utils/textFormatting';
import { isRTL as detectRTL } from '@/utils/rtlDetection';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, InfoIcon } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import EditableContent from './EditableContent';

interface SummaryDisplayProps {
  summary: string;
  isRTL: boolean;
  onChange?: (content: string) => void;
}

const SummaryDisplay = ({ summary, isRTL: initialIsRTL, onChange }: SummaryDisplayProps) => {
  const { toast } = useToast();
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  // ALWAYS check content directly for RTL, don't just rely on props
  const [isRTL, setIsRTL] = useState(initialIsRTL);
  const [formattedSummary, setFormattedSummary] = useState(() => formatSummary(summary, initialIsRTL));
  const [summaryMayBeIncomplete, setSummaryMayBeIncomplete] = useState(false);
  const [summaryWasEdited, setSummaryWasEdited] = useState(false);
  
  useEffect(() => {
    // CRITICAL: Content-based detection always takes priority
    const summaryHasRTL = detectRTL(summary);
    
    console.log('Summary RTL detection in SummaryDisplay:', { 
      providedIsRTL: initialIsRTL, 
      detectedFromContent: summaryHasRTL, 
      summaryStart: summary.substring(0, 30)
    });
    
    // Content-based detection ALWAYS overrides props for maximum reliability
    const shouldBeRTL = summaryHasRTL || initialIsRTL;
    
    if (shouldBeRTL) {
      console.log('Setting RTL mode to TRUE based on content or props');
      setIsRTL(true);
    } else {
      setIsRTL(initialIsRTL);
    }
    
    // Update formatted summary when RTL status changes
    setFormattedSummary(formatSummary(summary, shouldBeRTL));
    
    // Enhanced detection for incomplete summaries with improved logic
    if (!summaryWasEdited) {
      // More precise checks for incomplete summary detection
      const hebrewPunctuation = ['׃', '־', '׀', '.', '!', '?', ':', ';']; // Common Hebrew punctuation
      const endsWithProperPunctuation = hebrewPunctuation.some(punct => summary.endsWith(punct));
      
      // Check for HTML formatting (likely an edited summary)
      const hasHtmlFormatting = /<\/?[^>]+(>|$)/g.test(summary);
      
      // Detect if the summary ends with a Markdown header
      const endsWithHeader = /\*\*[\w\s\u0590-\u05FF]+\*\*\s*$/.test(summary);
      
      // Check for other indicators of incompleteness
      const explicitly_marked_incomplete = summary.includes('[תקציר לא הושלם בהצלחה') || 
                                          summary.includes('incomplete summary') ||
                                          summary.endsWith('...');
      
      // Check for abrupt ending without any punctuation (for longer summaries only)
      const abrupt_ending = !endsWithProperPunctuation && 
                           !endsWithHeader && 
                           !hasHtmlFormatting && 
                           summary.length > 100;
      
      const seemsTruncated = explicitly_marked_incomplete || abrupt_ending;
      
      // Logging for debugging
      console.log("Summary completeness check:", {
        summaryLength: summary.length,
        lastFewChars: summary.slice(-20),
        endsWithProperPunctuation,
        hasHtmlFormatting,
        endsWithHeader,
        explicitly_marked_incomplete,
        abrupt_ending,
        seemsTruncated,
        summaryWasEdited
      });
      
      // Set the state for UI only, don't modify content
      setSummaryMayBeIncomplete(seemsTruncated);
      
      if (seemsTruncated) {
        toast({
          title: "Summary may be incomplete",
          description: "The AI summary may be incomplete. Please check for any missing content.",
          variant: "destructive"
        });
      }
    } else {
      // If the summary was manually edited, we assume it's complete
      setSummaryMayBeIncomplete(false);
    }
  }, [summary, initialIsRTL, toast, summaryWasEdited]);

  // Generate language attribute for proper rendering
  const langAttribute = isRTL ? 'he' : 'en';

  // Handle updates to editable content
  const handleContentChange = (newContent: string) => {
    console.log("Content updated:", newContent.substring(0, 30) + "...");
    
    // Mark as edited to bypass truncation checks
    setSummaryWasEdited(true);
    
    // Since content was edited, consider it complete
    setSummaryMayBeIncomplete(false);
    
    if (onChange) {
      // Pass the content to the parent component
      onChange(newContent);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className={`flex justify-between items-center mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <h4 className={`text-sm font-medium text-gray-700 ${
          isRTL ? 'text-right' : 'text-left'
        }`}>AI Summary</h4>
        
        <button 
          onClick={() => setShowDebugInfo(!showDebugInfo)}
          className="text-xs text-gray-500 flex items-center gap-1 hover:text-gray-700 transition-colors"
          aria-label={showDebugInfo ? "Hide debug information" : "Show debug information"}
        >
          <InfoIcon size={14} />
          {showDebugInfo ? "Hide Details" : "Show Details"}
        </button>
      </div>
      
      {/* Show UI warning only when needed, don't inject into content */}
      {summaryMayBeIncomplete && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Summary may be incomplete. Please check for any missing content.
          </AlertDescription>
        </Alert>
      )}
      
      {showDebugInfo && (
        <Alert variant="default" className="mb-4 text-xs">
          <div className="space-y-1">
            <p>Summary length: {summary.length} characters</p>
            <p>Sections: {(summary.match(/\*\*[^*]+\*\*/g) || []).length}</p>
            <p>Hebrew chars: {(summary.match(/[\u0590-\u05FF\uFB1D-\uFB4F]/g) || []).length}</p>
            <p>Last 20 chars: "{summary.slice(-20)}"</p>
            <p>Edited: {summaryWasEdited.toString()}</p>
            <p>Incomplete: {summaryMayBeIncomplete.toString()}</p>
            <p>RTL mode: {isRTL.toString()}</p>
            <p>RTL detected from content: {detectRTL(summary).toString()}</p>
          </div>
        </Alert>
      )}
      
      <Card className="w-full flex-1 bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
        <ScrollArea className="h-full w-full" type="auto">
          <div 
            className={`p-6 ${isRTL ? 'rtl-summary' : ''}`}
            dir={isRTL ? 'rtl' : 'ltr'}
            lang={langAttribute}
            style={{
              direction: isRTL ? 'rtl' : 'ltr',
              textAlign: isRTL ? 'right' : 'left',
              unicodeBidi: isRTL ? 'plaintext' : 'normal'
            }}
          >
            <EditableContent 
              initialContent={formattedSummary.__html}
              isRTL={isRTL}
              onChange={handleContentChange}
            />
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
};

export default SummaryDisplay;
