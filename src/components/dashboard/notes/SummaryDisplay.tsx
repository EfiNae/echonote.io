
import { formatSummary } from '@/utils/summaryFormatting';
import { isRTL as detectRTL } from '@/utils/rtlDetection';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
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
      {/* Always keep the summary title in the correct direction regardless of content */}
      <div className="mb-4 text-left">
        <h4 className="text-sm font-medium text-gray-700">
          EchoNote Summary
        </h4>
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
      
      <Card className={`w-full flex-1 bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden ${isRTL ? 'rtl-container' : ''}`}>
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
