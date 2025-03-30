
import { formatSummary } from '@/utils/summaryFormatting';
import { isRTL as detectRTL } from '@/utils/rtlDetection';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, InfoIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState, useRef } from "react";
import EditableContent from './EditableContent';
import { isSummaryTruncated } from '@/utils/summaryProcessing';

interface SummaryDisplayProps {
  summary: string;
  isRTL: boolean;
  onChange?: (content: string) => void;
  onHasChanges?: (hasChanges: boolean) => void;
}

const SummaryDisplay = ({ 
  summary, 
  isRTL: initialIsRTL, 
  onChange,
  onHasChanges 
}: SummaryDisplayProps) => {
  const { toast } = useToast();
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  // ALWAYS check content directly for RTL, don't just rely on props
  const [isRTL, setIsRTL] = useState(initialIsRTL);
  const [formattedSummary, setFormattedSummary] = useState(() => formatSummary(summary || '', initialIsRTL));
  const [summaryMayBeIncomplete, setSummaryMayBeIncomplete] = useState(false);
  const [summaryWasEdited, setSummaryWasEdited] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [currentContent, setCurrentContent] = useState("");
  
  useEffect(() => {
    // CRITICAL: Content-based detection always takes priority
    const summaryHasRTL = detectRTL(summary || '');
    
    // Content-based detection ALWAYS overrides props for maximum reliability
    const shouldBeRTL = summaryHasRTL || initialIsRTL;
    
    setIsRTL(shouldBeRTL);
    
    // Log RTL detection info
    console.log(`RTL detection for summary: ${shouldBeRTL}`, {
      summaryHasRTL,
      initialIsRTL,
      finalDecision: shouldBeRTL
    });
    
    // Update formatted summary when RTL status changes
    setFormattedSummary(formatSummary(summary || '', shouldBeRTL));
    
    // Enhanced detection for incomplete summaries with improved logic
    if (!summaryWasEdited) {
      // Use the utility function to check if summary appears truncated
      const seemsTruncated = isSummaryTruncated(summary || '');
      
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

  // Handle notification of content changes
  const handleContentChanged = () => {
    // Note that content has changed
    setHasUnsavedChanges(true);
    setSummaryWasEdited(true);
    
    // Signal to parent component
    if (onHasChanges) {
      onHasChanges(true);
    }
  };

  // Handle content updates
  const handleContentUpdate = (content: string) => {
    setCurrentContent(content);
    
    // Make content available to parent if needed
    if (onChange) {
      onChange(content);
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
            <p>Summary length: {(summary || '').length} characters</p>
            <p>Sections: {((summary || '').match(/\*\*[^*]+\*\*/g) || []).length}</p>
            <p>Hebrew chars: {((summary || '').match(/[\u0590-\u05FF\uFB1D-\uFB4F]/g) || []).length}</p>
            <p>Last 20 chars: "{(summary || '').slice(-20)}"</p>
            <p>Edited: {summaryWasEdited.toString()}</p>
            <p>Incomplete: {summaryMayBeIncomplete.toString()}</p>
            <p>RTL mode: {isRTL.toString()}</p>
            <p>RTL detected from content: {detectRTL(summary || '').toString()}</p>
            <p>Has unsaved changes: {hasUnsavedChanges.toString()}</p>
            <p>Current content length: {currentContent.length}</p>
          </div>
        </Alert>
      )}
      
      <Card className={`w-full flex-1 bg-white rounded-lg border border-gray-100 shadow-sm ${isRTL ? 'rtl-container' : ''}`}>
        <div 
          className={`p-6 h-full ${isRTL ? 'rtl-summary' : ''}`}
          dir={isRTL ? "rtl" : "ltr"}
          lang={langAttribute}
        >
          <EditableContent 
            initialContent={formattedSummary.__html || '<p><br></p>'}
            isRTL={isRTL}
            onChange={handleContentUpdate}
            onContentChanged={handleContentChanged}
          />
        </div>
      </Card>
    </div>
  );
};

export default SummaryDisplay;
